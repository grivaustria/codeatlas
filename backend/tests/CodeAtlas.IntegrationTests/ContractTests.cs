using System.Net;
using System.Net.Http.Json;
using CodeAtlas.Domain.Auditing;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CodeAtlas.IntegrationTests;

/// <summary>The envelope, security headers and audit trail every feature relies on.</summary>
public sealed class ContractTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Health_is_anonymous_and_uses_the_envelope()
    {
        var response = await factory.CreateClient().GetAsync("/api/health", Ct);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var envelope = await response.ReadEnvelopeAsync();
        Assert.Equal("NONE", envelope.ErrorType());
        Assert.Equal("ok", envelope.GetProperty("data").GetProperty("status").GetString());
        Assert.False(string.IsNullOrEmpty(envelope.GetProperty("meta").GetProperty("requestId").GetString()));
    }

    [Fact]
    public async Task Responses_carry_the_security_headers()
    {
        var response = await factory.CreateClient().GetAsync("/api/health", Ct);
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
    }

    [Fact]
    public async Task Validation_errors_list_each_field()
    {
        var response = await factory.CreateClient().PostAsJsonAsync("/api/auth/login", new { }, Ct);
        var envelope = await response.ReadEnvelopeAsync();
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("VALIDATION_ERROR", envelope.ErrorType());
        Assert.Contains(" | ", envelope.GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Changes_are_audited_with_the_device_and_without_secrets()
    {
        await factory.CreateOwnerClientAsync(userAgent: "AuditProbe/2.0");

        using var scope = factory.Services.CreateScope();
        var logs = await scope.ServiceProvider.GetRequiredService<IDbContextFactory<LogsDbContext>>().CreateDbContextAsync(Ct);
        var update = await logs.AuditLogs
            .Where(l => l.EntityName == "AppUser" && l.Action == AuditLog.ActionUpdate && l.DeviceName == "AuditProbe/2.0")
            .FirstOrDefaultAsync(Ct);

        Assert.NotNull(update);
        Assert.Contains("LastLoginAt", update.ChangedData, StringComparison.Ordinal);
        Assert.DoesNotContain("AQAAAA", update.NewData, StringComparison.Ordinal); // password hashes start with this
        Assert.False(await logs.AuditLogs.AnyAsync(l => l.EntityName == "RefreshToken", Ct));
    }
}
