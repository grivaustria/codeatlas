using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Features.Execution;
using CodeAtlas.Domain.Execution;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>
/// Phase 7b execution queue (D-47): the API enqueues, reads and cancels; the dispatcher claims and completes. No
/// code runs here: the sandbox is the worker's (container tests run in CI, `ContainerRunnerTests`).
/// </summary>
public sealed class ExecutionTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    /// <summary>Tests share one database: finish every active job so limits and claims start clean.</summary>
    private async Task ResetQueueAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
        await db.ExecutionJobs.Where(j => j.Status == ExecutionStatus.Queued || j.Status == ExecutionStatus.Running)
            .ExecuteUpdateAsync(set => set.SetProperty(j => j.Status, ExecutionStatus.Cancelled), Ct);
    }

    private static async Task<string> ScratchAsync(HttpClient owner, params (string Path, string Content)[] files)
    {
        var response = await owner.PostAsJsonAsync(
            "/api/workspaces",
            new { name = "Run " + Guid.NewGuid().ToString("N")[..8], template = "static", files = files.Select(f => new { path = f.Path, content = f.Content }).ToArray() },
            Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await DataAsync(response)).GetProperty("uid").GetString()!;
    }

    private static async Task<JsonElement> RunAsync(HttpClient owner, string workspaceUid, HttpStatusCode expected = HttpStatusCode.Created)
    {
        var response = await owner.PostAsync($"/api/workspaces/{workspaceUid}/runs", null, Ct);
        Assert.Equal(expected, response.StatusCode);
        return await response.ReadEnvelopeAsync();
    }

    private static T Service<T>(IServiceScope scope)
        where T : notnull => scope.ServiceProvider.GetRequiredService<T>();

    [Fact]
    public async Task Running_a_workspace_queues_a_job_with_its_runtime_and_entry()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, ("main.py", "print('hi')"), ("helpers.py", "X = 1"));

        var run = (await RunAsync(owner, workspace)).GetProperty("data");
        Assert.Equal("python", run.GetProperty("runtime").GetString());
        Assert.Equal("queued", run.GetProperty("status").GetString());
        Assert.Equal("main.py", run.GetProperty("entryPath").GetString());
        Assert.Equal(JsonValueKind.Null, run.GetProperty("result").ValueKind);

        var read = await DataAsync(await owner.GetAsync("/api/runs/" + run.GetProperty("uid").GetString(), Ct));
        Assert.Equal("queued", read.GetProperty("status").GetString());
    }

    [Theory]
    [InlineData("index.tsx", "export default () => null;", "main.py", "print(1)")]
    [InlineData("a.py", "print(1)", "b.py", "print(2)")]
    [InlineData("q.sql", "select 1;", "p.py", "print(1)")]
    [InlineData("notes.md", "# hi", "data.json", "{}")]
    public async Task Files_that_cannot_run_on_the_server_are_400(string path1, string content1, string path2, string content2)
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, (path1, content1), (path2, content2));
        Assert.Equal("VALIDATION_ERROR", (await RunAsync(owner, workspace, HttpStatusCode.BadRequest)).ErrorType());
    }

    [Fact]
    public async Task A_user_may_have_three_active_runs()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, ("main.sql", "select 1;"));
        for (var i = 0; i < ExecutionService.MaxActivePerUser; i++)
        {
            await RunAsync(owner, workspace);
        }

        Assert.Equal("TOO_MANY_REQUESTS", (await RunAsync(owner, workspace, HttpStatusCode.TooManyRequests)).ErrorType());
    }

    [Fact]
    public async Task Visitors_cannot_run_read_or_cancel()
    {
        var visitor = factory.CreateClient();
        var id = Guid.NewGuid();
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.PostAsync($"/api/workspaces/{id}/runs", null, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.PostAsync($"/api/assets/{id}/versions/current/runs", null, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.GetAsync($"/api/runs/{id}", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await visitor.PostAsync($"/api/runs/{id}/cancel", null, Ct)).StatusCode);
    }

    [Fact]
    public async Task Cancelling_a_queued_run_finishes_it_and_the_worker_never_sees_it()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, ("main.py", "print(1)"));
        var uid = (await RunAsync(owner, workspace)).GetProperty("data").GetProperty("uid").GetString();

        var cancelled = await DataAsync(await owner.PostAsync($"/api/runs/{uid}/cancel", null, Ct));
        Assert.Equal("cancelled", cancelled.GetProperty("status").GetString());

        using var scope = factory.Services.CreateScope();
        Assert.Null(await Service<JobDispatcher>(scope).ClaimNextAsync("test-worker", Ct));
    }

    [Fact]
    public async Task A_claimed_job_runs_once_and_its_result_is_readable()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, ("main.py", "print('hello')"));
        var uid = (await RunAsync(owner, workspace)).GetProperty("data").GetProperty("uid").GetString();

        using var first = factory.Services.CreateScope();
        using var second = factory.Services.CreateScope();
        var claimed = await Service<JobDispatcher>(first).ClaimNextAsync("worker-a", Ct);
        Assert.NotNull(claimed);
        Assert.Null(await Service<JobDispatcher>(second).ClaimNextAsync("worker-b", Ct));
        Assert.Equal(RuntimeCatalog.Python, claimed.Request.Runtime);
        Assert.Equal("main.py", claimed.Request.EntryPath);
        Assert.Equal("print('hello')", Assert.Single(claimed.Request.Files).Content);

        var running = await DataAsync(await owner.GetAsync($"/api/runs/{uid}", Ct));
        Assert.Equal("running", running.GetProperty("status").GetString());

        await Service<JobDispatcher>(first).CompleteAsync(
            claimed.JobId, new RunOutcome(ExecutionStatus.Succeeded, 0, 42, "hello\n", false, string.Empty, false), Ct);
        var done = await DataAsync(await owner.GetAsync($"/api/runs/{uid}", Ct));
        Assert.Equal("succeeded", done.GetProperty("status").GetString());
        Assert.Equal("hello\n", done.GetProperty("result").GetProperty("stdout").GetString());
        Assert.Equal(0, done.GetProperty("result").GetProperty("exitCode").GetInt32());
    }

    [Fact]
    public async Task Cancelling_a_running_job_asks_the_worker_to_stop_it()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, ("main.py", "while True: pass"));
        var uid = (await RunAsync(owner, workspace)).GetProperty("data").GetProperty("uid").GetString();
        using var scope = factory.Services.CreateScope();
        var dispatcher = Service<JobDispatcher>(scope);
        var claimed = (await dispatcher.ClaimNextAsync("worker-a", Ct))!;
        Assert.False(await dispatcher.IsCancelRequestedAsync(claimed.JobId, Ct));

        var response = await DataAsync(await owner.PostAsync($"/api/runs/{uid}/cancel", null, Ct));
        Assert.Equal("running", response.GetProperty("status").GetString());
        Assert.True(response.GetProperty("cancelRequested").GetBoolean());
        Assert.True(await dispatcher.IsCancelRequestedAsync(claimed.JobId, Ct));
    }

    [Fact]
    public async Task A_job_left_running_by_a_lost_worker_is_failed()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var workspace = await ScratchAsync(owner, ("main.sql", "select 1;"));
        var uid = (await RunAsync(owner, workspace)).GetProperty("data").GetProperty("uid").GetString();
        using var scope = factory.Services.CreateScope();
        var claimed = (await Service<JobDispatcher>(scope).ClaimNextAsync("worker-a", Ct))!;
        var longAgo = DateTime.UtcNow.AddHours(-1);
        await Service<IAppDbContext>(scope).ExecutionJobs.Where(j => j.ExecutionJobId == claimed.JobId)
            .ExecuteUpdateAsync(set => set.SetProperty(j => j.StartedAt, longAgo), Ct);

        Assert.Equal(1, await Service<JobDispatcher>(scope).RecoverStaleAsync(TimeSpan.FromMinutes(1), Ct));
        var failed = await DataAsync(await owner.GetAsync($"/api/runs/{uid}", Ct));
        Assert.Equal("failed", failed.GetProperty("status").GetString());
        Assert.Equal(JobDispatcher.LostWorkerMessage, failed.GetProperty("result").GetProperty("stderr").GetString());
    }

    [Fact]
    public async Task A_stored_version_can_run()
    {
        await ResetQueueAsync();
        var owner = await factory.CreateOwnerClientAsync();
        var asset = await DataAsync(await owner.PostAsJsonAsync(
            "/api/assets", new { name = "Run " + Guid.NewGuid().ToString("N")[..8], summary = "s", typeCode = "snippet", technologyCode = "csharp", visibility = "Private" }, Ct));
        var assetUid = asset.GetProperty("uid").GetString();
        var saved = await owner.PostAsJsonAsync(
            $"/api/assets/{assetUid}/versions",
            new { bump = "patch", baseVersion = "1.0.0", changeDescription = "Code", files = new[] { new { path = "Program.cs", content = "System.Console.WriteLine(1);" } } },
            Ct);
        Assert.Equal(HttpStatusCode.Created, saved.StatusCode);

        var run = await DataAsync(await owner.PostAsync($"/api/assets/{assetUid}/versions/current/runs", null, Ct));
        Assert.Equal("dotnet", run.GetProperty("runtime").GetString());
        Assert.Equal(JsonValueKind.Null, run.GetProperty("entryPath").ValueKind);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.PostAsync($"/api/assets/{assetUid}/versions/9.9.9/runs", null, Ct)).StatusCode);
    }

    [Fact]
    public async Task Availability_is_public_and_on_by_default()
    {
        var data = await DataAsync(await factory.CreateClient().GetAsync("/api/runs/availability", Ct));
        Assert.True(data.GetProperty("enabled").GetBoolean());
    }

    [Fact]
    public async Task With_runs_off_nothing_is_queued_and_the_reason_is_503()
    {
        using var off = new ApiFactory { ExecutionEnabled = false };
        var owner = await off.CreateOwnerClientAsync();
        Assert.False((await DataAsync(await off.CreateClient().GetAsync("/api/runs/availability", Ct))).GetProperty("enabled").GetBoolean());
        var workspace = await ScratchAsync(owner, ("main.py", "print('hi')"));

        Assert.Equal("EXECUTION_DISABLED", (await RunAsync(owner, workspace, HttpStatusCode.ServiceUnavailable)).ErrorType());
        using var scope = off.Services.CreateScope();
        Assert.Equal(0, await Service<IAppDbContext>(scope).ExecutionJobs.CountAsync(Ct));
    }
}
