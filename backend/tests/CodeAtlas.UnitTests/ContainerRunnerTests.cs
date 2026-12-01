using CodeAtlas.Application.Features.Execution;
using CodeAtlas.Domain.Execution;
using CodeAtlas.Infrastructure.Execution;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace CodeAtlas.UnitTests;

/// <summary>
/// Real containers (D-48, D-49): the C# exit criterion, the other runtimes, and the limits a runaway job hits.
/// They need a Docker engine, so they run only where <c>CODEATLAS_CONTAINER_TESTS=1</c> (the CI job
/// <c>worker-containers</c>); everywhere else they are skipped, never silently passed.
/// </summary>
[Trait("Category", "Container")]
public sealed class ContainerRunnerTests
{
    private static readonly bool Enabled = Environment.GetEnvironmentVariable("CODEATLAS_CONTAINER_TESTS") == "1";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static Task<bool> NeverCancel(CancellationToken _) => Task.FromResult(false);

    private static Task<RunOutcome> RunAsync(RuntimeDefinition runtime, string? entry, RunFile[] files, RuntimeLimits? limits = null, Func<CancellationToken, Task<bool>>? cancel = null)
    {
        Assert.SkipUnless(Enabled, "Container tests run in CI (CODEATLAS_CONTAINER_TESTS=1); this machine has no Docker engine.");
        var runner = new DockerRunner(Options.Create(new DockerOptions()), NullLogger<DockerRunner>.Instance);
        var request = new RunRequest("codeatlas-test-" + Guid.NewGuid().ToString("N"), runtime, files, entry, limits ?? runtime.Limits);
        return runner.RunAsync(request, cancel ?? NeverCancel, Ct);
    }

    private static Task<RunOutcome> PythonAsync(string code, RuntimeLimits? limits = null, Func<CancellationToken, Task<bool>>? cancel = null) =>
        RunAsync(RuntimeCatalog.Python, "main.py", [new RunFile("main.py", code)], limits, cancel);

    [Fact]
    public async Task A_csharp_snippet_runs_isolated()
    {
        var outcome = await RunAsync(RuntimeCatalog.Dotnet, null,
        [
            new RunFile("Program.cs", "Console.WriteLine(Greeter.Hello(\"C#\"));"),
            new RunFile("Lib/Greeter.cs", "public static class Greeter { public static string Hello(string who) => \"Hello from \" + who; }"),
        ]);

        Assert.True(outcome.Status == ExecutionStatus.Succeeded, outcome.Stdout + outcome.Stderr);
        Assert.Equal("Hello from C#", outcome.Stdout.Trim());
    }

    [Fact]
    public async Task A_csharp_compile_error_is_a_failed_run_with_the_message()
    {
        var outcome = await RunAsync(RuntimeCatalog.Dotnet, null, [new RunFile("Program.cs", "Console.WriteLine(undefinedName);")]);
        Assert.Equal(ExecutionStatus.Failed, outcome.Status);
        Assert.Contains("CS0103", outcome.Stdout + outcome.Stderr, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Python_runs_the_entry_file_with_its_helpers()
    {
        var outcome = await RunAsync(RuntimeCatalog.Python, "main.py",
            [new RunFile("main.py", "from helpers import twice\nprint(twice(21))"), new RunFile("helpers.py", "def twice(n): return n * 2")]);
        Assert.True(outcome.Status == ExecutionStatus.Succeeded, outcome.Stderr);
        Assert.Equal("42", outcome.Stdout.Trim());
    }

    [Fact]
    public async Task Sql_runs_on_a_fresh_database_and_prints_result_sets()
    {
        var outcome = await RunAsync(RuntimeCatalog.Sql, "main.sql",
            [new RunFile("main.sql", "create table t (id integer, name text);\ninsert into t values (1, 'one'), (2, 'two');\nselect id, name from t order by id;")]);
        Assert.True(outcome.Status == ExecutionStatus.Succeeded, outcome.Stderr);
        Assert.Equal(["id\tname", "1\tone", "2\ttwo"], outcome.Stdout.Trim().Split('\n'));
    }

    [Fact]
    public async Task A_runaway_loop_is_stopped_at_the_timeout()
    {
        var outcome = await PythonAsync("while True:\n    pass", RuntimeCatalog.Python.Limits with { TimeoutMs = 3000 });
        Assert.Equal(ExecutionStatus.TimedOut, outcome.Status);
        Assert.InRange(outcome.DurationMs, 3000, 20_000);
    }

    [Fact]
    public async Task The_network_is_unreachable()
    {
        var outcome = await PythonAsync(
            "import socket\ntry:\n    socket.create_connection(('1.1.1.1', 80), timeout=3)\n    print('connected')\nexcept OSError as e:\n    print('blocked', type(e).__name__)");
        Assert.Equal(ExecutionStatus.Succeeded, outcome.Status);
        Assert.StartsWith("blocked", outcome.Stdout.Trim(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Memory_beyond_the_limit_kills_the_run()
    {
        var outcome = await PythonAsync("data = bytearray(512 * 1024 * 1024)\nprint('allocated')", RuntimeCatalog.Python.Limits with { MemoryMb = 128 });
        Assert.Equal(ExecutionStatus.Failed, outcome.Status);
        Assert.DoesNotContain("allocated", outcome.Stdout, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_fork_bomb_hits_the_process_limit()
    {
        var outcome = await PythonAsync(
            "import os, time\nn = 0\ntry:\n    while True:\n        if os.fork() == 0:\n            time.sleep(5)\n            os._exit(0)\n        n += 1\nexcept OSError:\n    print('capped at', n)");
        Assert.Equal(ExecutionStatus.Succeeded, outcome.Status);
        var count = int.Parse(outcome.Stdout.Trim().Split(' ')[^1], System.Globalization.CultureInfo.InvariantCulture);
        Assert.InRange(count, 1, RuntimeCatalog.Python.Limits.Pids);
    }

    [Fact]
    public async Task Output_is_capped_at_one_megabyte()
    {
        var outcome = await PythonAsync("import sys\nsys.stdout.write('x' * (3 * 1024 * 1024))");
        Assert.Equal(ExecutionStatus.Succeeded, outcome.Status);
        Assert.True(outcome.StdoutTruncated);
        Assert.Equal(DockerRunner.MaxOutputBytes, outcome.Stdout.Length);
    }

    [Fact]
    public async Task The_root_file_system_is_read_only_and_work_is_writable()
    {
        var outcome = await PythonAsync(
            "import os\ntry:\n    open('/etc/codeatlas', 'w')\n    print('root writable')\nexcept OSError:\n    print('root read-only')\nopen('/work/ok.txt', 'w').write('x')\nprint('work writable', os.getuid())");
        Assert.Equal(ExecutionStatus.Succeeded, outcome.Status);
        Assert.Equal(["root read-only", "work writable 10001"], outcome.Stdout.Trim().Split('\n'));
    }

    [Fact]
    public async Task Cancel_stops_a_running_job()
    {
        var started = DateTime.UtcNow;
        var outcome = await PythonAsync(
            "import time\nwhile True:\n    time.sleep(0.1)",
            cancel: _ => Task.FromResult(DateTime.UtcNow - started > TimeSpan.FromSeconds(2)));
        Assert.Equal(ExecutionStatus.Cancelled, outcome.Status);
    }
}
