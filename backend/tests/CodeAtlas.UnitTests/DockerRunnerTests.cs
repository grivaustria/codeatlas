using System.Formats.Tar;
using System.Text;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Execution;
using CodeAtlas.Infrastructure.Execution;

namespace CodeAtlas.UnitTests;

/// <summary>The isolation contract of a run (D-48, D-49), checked without Docker.</summary>
public sealed class DockerRunnerTests
{
    private static RunRequest Request(RuntimeDefinition runtime, string? entry, params RunFile[] files) =>
        new("codeatlas-run-test", runtime, files, entry, runtime.Limits);

    [Fact]
    public void Every_isolation_flag_is_passed()
    {
        var args = DockerRunner.Arguments(Request(RuntimeCatalog.Python, "main.py", new RunFile("main.py", "print(1)")));
        var joined = string.Join(' ', args);

        Assert.Equal(["run", "--rm", "-i"], args.Take(3));
        Assert.Contains("--network none", joined, StringComparison.Ordinal);
        Assert.Contains("--read-only", args);
        Assert.Contains("--user " + DockerRunner.User, joined, StringComparison.Ordinal);
        Assert.Contains("--cap-drop ALL", joined, StringComparison.Ordinal);
        Assert.Contains("--security-opt no-new-privileges", joined, StringComparison.Ordinal);
        Assert.Contains("--pids-limit 64", joined, StringComparison.Ordinal);
        Assert.Contains("--memory 256m", joined, StringComparison.Ordinal);
        Assert.Contains("--memory-swap 256m", joined, StringComparison.Ordinal);
        Assert.Contains("--cpus 1", joined, StringComparison.Ordinal);
        Assert.Contains("--ulimit nofile=256:256", joined, StringComparison.Ordinal);
        Assert.Contains(args, a => a.StartsWith("/work:rw,exec,nosuid,nodev", StringComparison.Ordinal));
        Assert.DoesNotContain(args, a => a is "-v" or "--volume" or "--mount" or "--privileged");
    }

    [Fact]
    public void The_entry_path_is_a_separate_argument_never_part_of_the_script()
    {
        var args = DockerRunner.Arguments(Request(RuntimeCatalog.Python, "evil;rm -rf.py", new RunFile("evil;rm -rf.py", "x")));
        Assert.Equal(["sh", "-c", RuntimeCatalog.Python.Script, "sh", "evil;rm -rf.py"], args.TakeLast(5));
        Assert.DoesNotContain("evil", RuntimeCatalog.Python.Script, StringComparison.Ordinal);
    }

    [Fact]
    public void The_tar_holds_support_files_and_the_user_files_under_the_source_folder()
    {
        var tar = DockerRunner.Tar(Request(RuntimeCatalog.Dotnet, null, new RunFile("Program.cs", "Console.WriteLine(1);"), new RunFile("Lib/Util.cs", "class U {}")));
        var entries = new Dictionary<string, string>();
        using var reader = new TarReader(new MemoryStream(tar));
        while (reader.GetNextEntry() is { } entry)
        {
            using var text = new StreamReader(entry.DataStream!, Encoding.UTF8);
            entries[entry.Name] = text.ReadToEnd();
            Assert.Equal(TarEntryType.RegularFile, entry.EntryType);
        }

        Assert.Equal(["app/NuGet.config", "app/run.csproj", "app/src/Lib/Util.cs", "app/src/Program.cs"], entries.Keys.Order(StringComparer.Ordinal));
        Assert.Contains("<clear />", entries["app/NuGet.config"], StringComparison.Ordinal);
        Assert.Equal("Console.WriteLine(1);", entries["app/src/Program.cs"]);
    }

    [Fact]
    public async Task Output_beyond_the_cap_is_read_but_not_kept()
    {
        var (text, truncated) = await CappedReader.ReadAsync(new MemoryStream(new byte[3000]), 1000);
        Assert.Equal(1000, text.Length);
        Assert.True(truncated);

        var (small, cut) = await CappedReader.ReadAsync(new MemoryStream("hello"u8.ToArray()), 1000);
        Assert.Equal("hello", small);
        Assert.False(cut);
    }

    [Theory]
    [InlineData("dotnet", "Program.cs", "Lib/Util.cs")]
    [InlineData("python", "main.py", "util.py")]
    [InlineData("sql", "schema.sql", "README.md")]
    [InlineData(null, "index.tsx", "query.sql")]
    [InlineData(null, "a.py", "b.cs")]
    [InlineData(null, "notes.md", "data.json")]
    public void The_runtime_follows_the_files(string? expected, string first, string second) =>
        Assert.Equal(expected, RuntimeCatalog.Infer([first, second]));

    [Fact]
    public void Single_file_runtimes_need_one_file_or_a_main()
    {
        Assert.Equal("main.py", RuntimeCatalog.Plan([new RunFile("util.py", ""), new RunFile("main.py", "")]).EntryPath);
        Assert.Equal("q.sql", RuntimeCatalog.Plan([new RunFile("q.sql", "")]).EntryPath);
        Assert.Null(RuntimeCatalog.Plan([new RunFile("A.cs", ""), new RunFile("B.cs", "")]).EntryPath);
        Assert.Throws<ApiException>(() => RuntimeCatalog.Plan([new RunFile("a.py", ""), new RunFile("b.py", "")]));
    }
}
