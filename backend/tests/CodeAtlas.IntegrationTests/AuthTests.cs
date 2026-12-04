using System.Net;
using System.Net.Http.Json;

namespace CodeAtlas.IntegrationTests;

public sealed class AuthTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Protected_endpoints_require_a_token()
    {
        var response = await factory.CreateClient().GetAsync("/api/auth/me", Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("UNAUTHORIZED", (await response.ReadEnvelopeAsync()).ErrorType());
    }

    [Fact]
    public async Task Wrong_password_is_rejected()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/login", new { userName = ApiFactory.OwnerUser, password = "wrong-password-1" }, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task A_signed_in_owner_can_read_their_account()
    {
        var client = await factory.CreateOwnerClientAsync();
        var me = (await (await client.GetAsync("/api/auth/me", Ct)).ReadEnvelopeAsync()).GetProperty("data");
        Assert.Equal(ApiFactory.OwnerUser, me.GetProperty("userName").GetString());
        Assert.True(Guid.TryParse(me.GetProperty("uid").GetString(), out _));
    }

    [Fact]
    public async Task A_short_password_is_a_validation_error()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/login", new { userName = ApiFactory.OwnerUser, password = "short" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("VALIDATION_ERROR", (await response.ReadEnvelopeAsync()).ErrorType());
    }

    [Fact]
    public async Task Refresh_tokens_rotate_and_a_replayed_token_revokes_the_family()
    {
        var client = factory.CreateClient();
        var first = (await ApiFactory.LoginAsync(client)).GetProperty("refreshToken").GetString();

        var rotated = await client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = first }, Ct);
        Assert.Equal(HttpStatusCode.OK, rotated.StatusCode);
        var second = (await rotated.ReadEnvelopeAsync()).GetProperty("data").GetProperty("refreshToken").GetString();
        Assert.NotEqual(first, second);

        // Replaying the used token fails and also kills the token issued from it.
        var replay = await client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = first }, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, replay.StatusCode);
        var afterReplay = await client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = second }, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, afterReplay.StatusCode);
    }

    [Fact]
    public async Task Logout_revokes_the_refresh_token()
    {
        var client = factory.CreateClient();
        var token = (await ApiFactory.LoginAsync(client)).GetProperty("refreshToken").GetString();
        (await client.PostAsJsonAsync("/api/auth/logout", new { refreshToken = token }, Ct)).EnsureSuccessStatusCode();
        var refresh = await client.PostAsJsonAsync("/api/auth/refresh", new { refreshToken = token }, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }

    [Fact]
    public async Task Concurrent_refreshes_with_one_token_issue_at_most_one_new_pair()
    {
        var client = factory.CreateClient();
        var token = (await ApiFactory.LoginAsync(client)).GetProperty("refreshToken").GetString();

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ =>
            factory.CreateClient().PostAsJsonAsync("/api/auth/refresh", new { refreshToken = token }, Ct)));

        Assert.True(responses.Count(r => r.StatusCode == HttpStatusCode.OK) <= 1, string.Join(", ", responses.Select(r => (int)r.StatusCode)));
    }
}

public sealed class RateLimitTests : IDisposable
{
    private readonly ApiFactory factory = new() { AuthPermitsPerMinute = 2 };

    [Fact]
    public async Task Login_is_rate_limited_per_client()
    {
        var client = factory.CreateClient();
        var body = new { userName = ApiFactory.OwnerUser, password = "wrong-password-1" };
        await client.PostAsJsonAsync("/api/auth/login", body, TestContext.Current.CancellationToken);
        await client.PostAsJsonAsync("/api/auth/login", body, TestContext.Current.CancellationToken);
        var third = await client.PostAsJsonAsync("/api/auth/login", body, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.TooManyRequests, third.StatusCode);
        Assert.Equal("TOO_MANY_REQUESTS", (await third.ReadEnvelopeAsync()).ErrorType());
    }

    public void Dispose() => factory.Dispose();
}

public sealed class PublicRateLimitTests : IDisposable
{
    private readonly ApiFactory factory = new() { PublicPermitsPerMinute = 2 };

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Visitors_are_limited_on_heavy_reads_and_the_owner_is_not()
    {
        var visitor = factory.CreateClient();
        Assert.Equal(HttpStatusCode.OK, (await visitor.GetAsync("/api/search?q=card", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await visitor.GetAsync("/api/search?q=card", Ct)).StatusCode);
        var third = await visitor.GetAsync("/api/search?q=card", Ct);
        Assert.Equal(HttpStatusCode.TooManyRequests, third.StatusCode);
        Assert.Equal("TOO_MANY_REQUESTS", (await third.ReadEnvelopeAsync()).ErrorType());

        var owner = await factory.CreateOwnerClientAsync();
        for (var i = 0; i < 4; i++)
        {
            Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync("/api/search?q=card", Ct)).StatusCode);
        }
    }

    public void Dispose() => factory.Dispose();
}
