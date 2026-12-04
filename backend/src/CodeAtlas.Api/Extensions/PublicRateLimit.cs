using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace CodeAtlas.Api.Extensions;

/// <summary>
/// Anonymous reads that cost real work per request (search over documentation, compare, ZIP and npm builds):
/// <c>RateLimiting:PublicPermitsPerMinute</c> per IP for visitors; the signed-in owner is not limited. Phase 8
/// security review: protects the single API instance and the database quota from scripted loops.
/// </summary>
public static class PublicRateLimit
{
    public const string Policy = "public-heavy";

    public static IServiceCollection AddPublicRateLimit(this IServiceCollection services, IConfiguration configuration)
    {
        var permits = configuration.GetValue("RateLimiting:PublicPermitsPerMinute", 60);
        // Adds to the limiter options AuthExtensions creates; the shared OnRejected writes the 429 envelope.
        services.Configure<RateLimiterOptions>(limiter => limiter.AddPolicy(Policy, context =>
            context.User.Identity?.IsAuthenticated == true
                ? RateLimitPartition.GetNoLimiter("owner")
                : RateLimitPartition.GetFixedWindowLimiter(
                    AuthExtensions.ClientKey(context.Connection.RemoteIpAddress),
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = TimeSpan.FromMinutes(1) })));
        return services;
    }
}
