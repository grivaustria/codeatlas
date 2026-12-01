using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Domain.Execution;

namespace CodeAtlas.Application.Features.Execution;

/// <summary>A file handed to a run; content is untrusted data.</summary>
public sealed record RunFile(string Path, string Content);

/// <summary>Per-runtime limits (D-48): wall clock, memory, CPUs and process count.</summary>
public sealed record RuntimeLimits(int TimeoutMs, int MemoryMb, decimal Cpus, int Pids);

/// <summary>
/// How one runtime runs inside its container (D-49): the image, a fixed shell script (never built from user
/// input; the entry path is passed as <c>$1</c>), environment variables, and support files written next to the
/// user's files. Everything lands under <c>/work</c>, a tmpfs; the root file system is read-only.
/// </summary>
public sealed record RuntimeDefinition(
    string Name,
    string Image,
    string Script,
    IReadOnlyDictionary<string, string> Environment,
    IReadOnlyList<RunFile> SupportFiles,
    RuntimeLimits Limits,
    string SourceFolder);

/// <summary>What a set of files will run as: the runtime and, for single-file runtimes, the entry file.</summary>
public sealed record RunPlan(RuntimeDefinition Runtime, string? EntryPath);

/// <summary>
/// The pluggable runtimes (FR-RUN-04, D-49) and the rule that picks one from the files. A file set runs on the
/// server only when it holds C#, Python or SQL and no web files: those preview in the browser (Phase 4).
/// </summary>
public static class RuntimeCatalog
{
    public const string PythonImage = "python:3.13-slim";
    public const string DotnetImage = "mcr.microsoft.com/dotnet/sdk:10.0";

    private static readonly string[] WebExtensions = [".tsx", ".ts", ".jsx", ".js", ".mjs", ".cjs", ".html", ".css"];

    private static readonly Dictionary<string, string> Common = new()
    {
        ["HOME"] = "/work/home",
        ["TMPDIR"] = "/tmp",
        ["LANG"] = "C.UTF-8",
    };

    /// <summary>
    /// C# (first runtime): a generated console project around every <c>.cs</c> file. No package sources exist
    /// (empty NuGet.config) and the container has no network, so nothing is ever downloaded.
    /// </summary>
    public static readonly RuntimeDefinition Dotnet = new(
        ExecutionRuntime.Dotnet,
        DotnetImage,
        "set -e; mkdir -p /work/home; tar -x -C /work; cd /work/app; "
            + "dotnet build run.csproj -nologo -v q -clp:NoSummary -p:UseSharedCompilation=false -o /work/out >/work/build.log 2>&1 "
            + "|| { cat /work/build.log; exit 1; }; exec dotnet /work/out/run.dll",
        With(new Dictionary<string, string>
        {
            ["DOTNET_CLI_HOME"] = "/work/home",
            ["NUGET_PACKAGES"] = "/work/home/.nuget/packages",
            ["DOTNET_NOLOGO"] = "1",
            ["DOTNET_CLI_TELEMETRY_OPTOUT"] = "1",
            ["DOTNET_SKIP_FIRST_TIME_EXPERIENCE"] = "1",
            ["DOTNET_GENERATE_ASPNET_CERTIFICATE"] = "false",
            ["MSBUILDDISABLENODEREUSE"] = "1",
        }),
        [
            new RunFile("app/run.csproj", """
                <Project Sdk="Microsoft.NET.Sdk">
                  <PropertyGroup>
                    <OutputType>Exe</OutputType>
                    <TargetFramework>net10.0</TargetFramework>
                    <ImplicitUsings>enable</ImplicitUsings>
                    <Nullable>enable</Nullable>
                    <AssemblyName>run</AssemblyName>
                    <NuGetAudit>false</NuGetAudit>
                    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>
                  </PropertyGroup>
                  <ItemGroup>
                    <Compile Include="src/**/*.cs" />
                  </ItemGroup>
                </Project>
                """),
            new RunFile("app/NuGet.config", """
                <?xml version="1.0" encoding="utf-8"?>
                <configuration>
                  <packageSources>
                    <clear />
                  </packageSources>
                </configuration>
                """),
        ],
        new RuntimeLimits(TimeoutMs: 120_000, MemoryMb: 1024, Cpus: 2m, Pids: 512),
        "app/src");

    /// <summary>
    /// Python: <c>-E -s</c> ignore PYTHON* variables and user site-packages; not <c>-I</c>, which would also drop the
    /// script's folder from the import path and break imports between the project's own files.
    /// </summary>
    public static readonly RuntimeDefinition Python = new(
        ExecutionRuntime.Python,
        PythonImage,
        "set -e; mkdir -p /work/home; tar -x -C /work; cd /work/src; exec python -E -s -B \"$1\"",
        With(new Dictionary<string, string> { ["PYTHONDONTWRITEBYTECODE"] = "1", ["PYTHONUNBUFFERED"] = "1" }),
        [],
        new RuntimeLimits(TimeoutMs: 15_000, MemoryMb: 256, Cpus: 1m, Pids: 64),
        "src");

    /// <summary>SQL: the script runs statement by statement on a fresh in-memory SQLite database; result sets print as text.</summary>
    public static readonly RuntimeDefinition Sql = new(
        ExecutionRuntime.Sql,
        PythonImage,
        "set -e; mkdir -p /work/home; tar -x -C /work; cd /work/src; exec python -I -B /work/runner/run_sql.py \"$1\"",
        With(new Dictionary<string, string> { ["PYTHONDONTWRITEBYTECODE"] = "1", ["PYTHONUNBUFFERED"] = "1" }),
        [new RunFile("runner/run_sql.py", SqlRunnerScript)],
        new RuntimeLimits(TimeoutMs: 15_000, MemoryMb: 256, Cpus: 1m, Pids: 64),
        "src");

    public static readonly IReadOnlyList<RuntimeDefinition> All = [Dotnet, Python, Sql];

    public static RuntimeDefinition Get(string name) =>
        All.FirstOrDefault(r => r.Name == name) ?? throw new InvalidOperationException("Unknown runtime '" + name + "'.");

    /// <summary>The runtime for <paramref name="paths"/>; null when they are not a server-side program.</summary>
    public static string? Infer(IReadOnlyList<string> paths)
    {
        if (paths.Any(p => WebExtensions.Contains(Extension(p))))
        {
            return null;
        }

        var found = new[] { (".cs", ExecutionRuntime.Dotnet), (".py", ExecutionRuntime.Python), (".sql", ExecutionRuntime.Sql) }
            .Where(pair => paths.Any(p => Extension(p) == pair.Item1))
            .Select(pair => pair.Item2)
            .ToList();
        return found.Count == 1 ? found[0] : null;
    }

    /// <summary>The plan for <paramref name="files"/>; a 400 that says what to change when they cannot run.</summary>
    public static RunPlan Plan(IReadOnlyList<RunFile> files)
    {
        var paths = files.Select(f => f.Path).ToList();
        var runtime = Infer(paths) ?? throw ApiException.Validation(
            "Nothing to run on the server: add C# (.cs), Python (.py) or SQL (.sql) files, one language per project, "
            + "without web files (those run in the preview).");
        var definition = Get(runtime);
        if (runtime == ExecutionRuntime.Dotnet)
        {
            return new RunPlan(definition, null);
        }

        var extension = runtime == ExecutionRuntime.Python ? ".py" : ".sql";
        var candidates = paths.Where(p => Extension(p) == extension).ToList();
        var main = candidates.FirstOrDefault(p => p == "main" + extension);
        var entry = main ?? (candidates.Count == 1 ? candidates[0] : null);
        return entry is null
            ? throw ApiException.Validation("Several " + extension + " files: name the one to run main" + extension + ".")
            : new RunPlan(definition, entry);
    }

    private static string Extension(string path)
    {
        var dot = path.LastIndexOf('.');
        return dot < 0 || dot < path.LastIndexOf('/') ? string.Empty : path[dot..].ToLowerInvariant();
    }

    private static Dictionary<string, string> With(Dictionary<string, string> extra)
    {
        var all = new Dictionary<string, string>(Common);
        foreach (var (key, value) in extra)
        {
            all[key] = value;
        }

        return all;
    }

    private const string SqlRunnerScript = """
        import sqlite3, sys

        MAX_ROWS = 500

        def main(path):
            with open(path, encoding="utf-8") as f:
                script = f.read()
            db = sqlite3.connect(":memory:")
            statement = ""
            for line in script.splitlines(keepends=True):
                statement += line
                if not sqlite3.complete_statement(statement):
                    continue
                run(db, statement.strip())
                statement = ""
            if statement.strip():
                run(db, statement.strip())

        def run(db, statement):
            try:
                cursor = db.execute(statement)
            except sqlite3.Error as error:
                print("Error in: " + statement.splitlines()[0], file=sys.stderr)
                print(str(error), file=sys.stderr)
                sys.exit(1)
            if cursor.description is None:
                return
            print("\t".join(c[0] for c in cursor.description))
            rows = cursor.fetchmany(MAX_ROWS + 1)
            for row in rows[:MAX_ROWS]:
                print("\t".join("NULL" if v is None else str(v) for v in row))
            if len(rows) > MAX_ROWS:
                print("... more rows not shown")
            print()

        main(sys.argv[1])
        """;
}
