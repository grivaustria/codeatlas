using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Text;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>
/// NFR-PERF-01 (Phase 8): with 5,000 assets, the dashboard and list responses stay under 300 ms at the 95th
/// percentile. Opt-in (CODEATLAS_PERF_TESTS=1) and Postgres only (TEST_POSTGRES): in-memory SQLite numbers say nothing
/// about production. Timed in process (API + database, no network). Writes the numbers to performance.md next to the
/// test assembly and to the test output.
/// </summary>
public sealed class PerformanceTests
{
    private const int AssetCount = 5_000;
    private const int Samples = 200;
    private const double BudgetMs = 300;

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    /// <summary>"1" with TEST_POSTGRES for the real run; "any" also on SQLite, to check the test itself locally.</summary>
    private static bool Enabled => Environment.GetEnvironmentVariable("CODEATLAS_PERF_TESTS") switch
    {
        "1" => !string.IsNullOrEmpty(Environment.GetEnvironmentVariable("TEST_POSTGRES")),
        "any" => true,
        _ => false,
    };

    [Fact]
    public async Task Lists_and_the_dashboard_stay_under_300_ms_p95_with_5000_assets()
    {
        Assert.SkipUnless(Enabled, "Performance run: set CODEATLAS_PERF_TESTS=1 and TEST_POSTGRES (CI job `performance`).");
        using var factory = new ApiFactory { PublicPermitsPerMinute = 1_000_000 };
        var owner = await factory.CreateOwnerClientAsync();
        var visitor = factory.CreateClient();
        var seedTime = Stopwatch.StartNew();
        await SeedAsync(factory);
        seedTime.Stop();

        var cases = new (string Name, HttpClient Client, string Path)[]
        {
            ("Dashboard (owner)", owner, "/api/dashboard/summary"),
            ("Dashboard (visitor)", visitor, "/api/dashboard/summary"),
            ("Asset list, page 1 (owner)", owner, "/api/assets?page=1&pageSize=20"),
            ("Asset list, page 100 (visitor)", visitor, "/api/assets?page=100&pageSize=20"),
            ("Asset list by type and technology (owner)", owner, "/api/assets?type=component&technology=react&pageSize=50"),
            ("Asset list by tag (visitor)", visitor, "/api/assets?tag=perf-tag-7&pageSize=20"),
            ("Asset list search (owner)", owner, "/api/assets?search=perf%20asset%2042&pageSize=20"),
            ("Ctrl+K search (visitor)", visitor, "/api/search?q=perf%20asset%204"),
            ("Categories (visitor)", visitor, "/api/categories?pageSize=100"),
            ("Tags (visitor)", visitor, "/api/tags?pageSize=100"),
        };

        var rows = new List<(string Name, double P50, double P95, double Max)>();
        foreach (var (name, client, path) in cases)
        {
            for (var i = 0; i < 10; i++)
            {
                (await client.GetAsync(path, Ct)).EnsureSuccessStatusCode();
            }

            var timings = new List<double>(Samples);
            for (var i = 0; i < Samples; i++)
            {
                var watch = Stopwatch.StartNew();
                var response = await client.GetAsync(path, Ct);
                await response.Content.ReadAsByteArrayAsync(Ct);
                watch.Stop();
                Assert.Equal(HttpStatusCode.OK, response.StatusCode);
                timings.Add(watch.Elapsed.TotalMilliseconds);
            }

            timings.Sort();
            rows.Add((name, Percentile(timings, 0.50), Percentile(timings, 0.95), timings[^1]));
        }

        var report = Report(rows, seedTime.Elapsed);
        await File.WriteAllTextAsync(Path.Combine(AppContext.BaseDirectory, "performance.md"), report, Ct);
        TestContext.Current.TestOutputHelper?.WriteLine(report);
        Assert.All(rows, row => Assert.True(row.P95 < BudgetMs, $"{row.Name}: p95 {row.P95:F1} ms (budget {BudgetMs} ms)\n{report}"));
    }

    private static double Percentile(List<double> sorted, double p) =>
        sorted[Math.Min(sorted.Count - 1, (int)Math.Ceiling(p * sorted.Count) - 1)];

    private static string Report(List<(string Name, double P50, double P95, double Max)> rows, TimeSpan seed)
    {
        var text = new StringBuilder()
            .AppendLine(CultureInfo.InvariantCulture, $"# NFR-PERF-01: {AssetCount:N0} assets, {Samples} requests per case (seeded in {seed.TotalSeconds:F0} s)")
            .AppendLine()
            .AppendLine("| Case | p50 ms | p95 ms | max ms | Within 300 ms p95 |")
            .AppendLine("|---|---:|---:|---:|---|");
        foreach (var (name, p50, p95, max) in rows)
        {
            text.AppendLine(CultureInfo.InvariantCulture, $"| {name} | {p50:F1} | {p95:F1} | {max:F1} | {(p95 < BudgetMs ? "yes" : "**no**")} |");
        }

        return text.ToString();
    }

    /// <summary>5,000 assets (half Public), each with a current version, two files, an overview doc and two of 40 tags.</summary>
    private static async Task SeedAsync(ApiFactory factory)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
        var types = await db.AssetTypes.AsNoTracking().ToListAsync(Ct);
        var technologies = await db.Technologies.AsNoTracking().Where(t => t.Code == "react" || t.Code == "typescript" || t.Code == "csharp").ToListAsync(Ct);
        var licenseId = await db.Licenses.Where(l => l.Code == "mit").Select(l => l.LicenseId).SingleAsync(Ct);

        var categories = Enumerable.Range(0, 20).Select(i => new Category { Name = $"Perf category {i}", Slug = $"perf-category-{i}", SortOrder = i }).ToList();
        var tags = Enumerable.Range(0, 40).Select(i => new Tag { Name = $"Perf tag {i}", Slug = $"perf-tag-{i}" }).ToList();
        db.Categories.AddRange(categories);
        db.Tags.AddRange(tags);
        await db.SaveChangesAsync(Ct);

        const int batch = 500;
        for (var start = 0; start < AssetCount; start += batch)
        {
            var assets = new List<Asset>(batch);
            for (var i = start; i < start + batch; i++)
            {
                var isPublic = i % 2 == 0;
                var asset = new Asset
                {
                    Name = $"Perf asset {i}",
                    Slug = $"perf-asset-{i}",
                    Summary = $"Fictional asset {i} for the performance run.",
                    AssetTypeId = types[i % types.Count].AssetTypeId,
                    TechnologyId = technologies[i % technologies.Count].TechnologyId,
                    CategoryId = categories[i % categories.Count].CategoryId,
                    Visibility = isPublic ? AssetVisibility.Public : AssetVisibility.Private,
                    LicenseId = isPublic ? licenseId : null,
                    CopyrightHolder = isPublic ? "Example Owner" : null,
                    CopyrightYear = isPublic ? 2026 : null,
                    AssetTags = [new AssetTag { TagId = tags[i % tags.Count].TagId }, new AssetTag { TagId = tags[(i * 7 + 3) % tags.Count].TagId }],
                };
                asset.Versions.Add(new AssetVersion
                {
                    Version = "1.0.0",
                    Major = 1,
                    ChangeDescription = "Performance seed",
                    Files =
                    [
                        SeedFile($"src/perf-{i}.tsx", $"export const Perf{i} = () => null;\n"),
                        SeedFile("README.md", $"# Perf asset {i}\n"),
                    ],
                    Documentation = [new AssetDocumentation { Section = "overview", Markdown = $"Perf asset {i} shows how the library scales." }],
                });
                assets.Add(asset);
            }

            db.Assets.AddRange(assets);
            await db.SaveChangesAsync(Ct);
            assets.ForEach(a => a.CurrentVersionId = a.Versions.Single().AssetVersionId);
            await db.SaveChangesAsync(Ct);
            ((DbContext)db).ChangeTracker.Clear();
        }
    }

    private static AssetFile SeedFile(string path, string content) => new()
    {
        Path = path,
        Language = path.EndsWith(".md", StringComparison.Ordinal) ? "markdown" : "typescript",
        Content = content,
        SizeBytes = Encoding.UTF8.GetByteCount(content),
        Sha256 = Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(content))),
    };
}
