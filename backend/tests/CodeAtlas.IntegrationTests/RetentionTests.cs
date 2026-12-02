using System.Net;
using System.Net.Http.Json;
using CodeAtlas.Domain.Auditing;
using CodeAtlas.Infrastructure.Persistence;
using CodeAtlas.Infrastructure.Retention;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>One-month retention of logs and audit network data (D-55, legal programme Phase 4).</summary>
public sealed class RetentionTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    // Documentation addresses (RFC 5737): fictional test data.
    private const string OldIp = "203.0.113.7";
    private const string RecentIp = "203.0.113.8";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<Guid> CreateAssetAsync(HttpClient owner)
    {
        var response = await owner.PostAsJsonAsync("/api/assets", new { name = "Retention " + Guid.NewGuid().ToString("N")[..8], summary = "s", typeCode = "helper", visibility = "Private" }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.ReadEnvelopeAsync()).GetProperty("data").GetProperty("uid").GetGuid();
    }

    [Fact]
    public async Task Old_network_data_logs_and_tokens_are_purged_and_recent_ones_are_kept()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var oldUid = await CreateAssetAsync(owner);
        var recentUid = await CreateAssetAsync(owner);
        var now = DateTime.UtcNow;
        var old = now.AddDays(-40);
        var recent = now.AddDays(-5);

        using var scope = factory.Services.CreateScope();
        var app = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await app.Assets.Where(a => a.Uid == oldUid).ExecuteUpdateAsync(s => s.SetProperty(a => a.CreatedAt, old).SetProperty(a => a.UpdatedAt, (DateTime?)null).SetProperty(a => a.IPAddress, OldIp).SetProperty(a => a.DeviceName, "Old device"), Ct);
        await app.Assets.Where(a => a.Uid == recentUid).ExecuteUpdateAsync(s => s.SetProperty(a => a.CreatedAt, old).SetProperty(a => a.UpdatedAt, (DateTime?)recent).SetProperty(a => a.IPAddress, RecentIp).SetProperty(a => a.DeviceName, "Recent device"), Ct);

        var tokens = await app.RefreshTokens.OrderBy(t => t.RefreshTokenId).Select(t => t.RefreshTokenId).ToListAsync(Ct);
        Assert.NotEmpty(tokens);
        var expiredId = tokens[0];
        await app.RefreshTokens.Where(t => t.RefreshTokenId == expiredId).ExecuteUpdateAsync(s => s.SetProperty(t => t.ExpiresAt, old), Ct);

        var logsFactory = scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>();
        Guid oldLog = Guid.NewGuid(), recentLog = Guid.NewGuid();
        await using (var logs = await logsFactory.CreateDbContextAsync(Ct))
        {
            logs.AuditLogs.AddRange(
                new AuditLog { EntityName = "Probe", EntityUid = oldLog, Action = AuditLog.ActionUpdate },
                new AuditLog { EntityName = "Probe", EntityUid = recentLog, Action = AuditLog.ActionUpdate });
            await logs.SaveChangesAsync(Ct);
            await logs.AuditLogs.Where(a => a.EntityUid == oldLog).ExecuteUpdateAsync(s => s.SetProperty(a => a.CreatedAt, old), Ct);
            await logs.AuditLogs.Where(a => a.EntityUid == recentLog).ExecuteUpdateAsync(s => s.SetProperty(a => a.CreatedAt, recent), Ct);
        }

        int auditRowsBefore;
        await using (var logs = await logsFactory.CreateDbContextAsync(Ct))
        {
            auditRowsBefore = await logs.AuditLogs.CountAsync(a => a.CreatedAt >= now.AddDays(-30), Ct);
        }

        var result = await scope.ServiceProvider.GetRequiredService<RetentionService>().PurgeAsync(now, Ct);
        Assert.True(result.RowsAnonymised >= 1);
        Assert.True(result.AuditRowsDeleted >= 1);
        Assert.Equal(1, result.RefreshTokensDeleted);

        var assets = await app.Assets.AsNoTracking().Where(a => a.Uid == oldUid || a.Uid == recentUid).ToDictionaryAsync(a => a.Uid, Ct);
        Assert.Null(assets[oldUid].IPAddress);
        Assert.Null(assets[oldUid].DeviceName);
        Assert.Null(assets[oldUid].UpdatedAt); // a purge is not a change
        Assert.Equal(RecentIp, assets[recentUid].IPAddress);
        Assert.Equal("Recent device", assets[recentUid].DeviceName);

        Assert.False(await app.RefreshTokens.AnyAsync(t => t.RefreshTokenId == expiredId, Ct));
        Assert.Equal(tokens.Count - 1, await app.RefreshTokens.CountAsync(Ct));

        await using (var logs = await logsFactory.CreateDbContextAsync(Ct))
        {
            Assert.False(await logs.AuditLogs.AnyAsync(a => a.EntityUid == oldLog, Ct));
            Assert.True(await logs.AuditLogs.AnyAsync(a => a.EntityUid == recentLog, Ct));
            // The purge's bulk statements write no audit rows of their own.
            Assert.Equal(auditRowsBefore, await logs.AuditLogs.CountAsync(a => a.CreatedAt >= now.AddDays(-30), Ct));
        }
    }

    [Fact]
    public async Task A_second_run_finds_nothing_more_to_purge()
    {
        using var scope = factory.Services.CreateScope();
        var retention = scope.ServiceProvider.GetRequiredService<RetentionService>();
        await retention.PurgeAsync(DateTime.UtcNow, Ct);
        Assert.Equal(new RetentionResult(0, 0, 0), await retention.PurgeAsync(DateTime.UtcNow, Ct));
    }
}
