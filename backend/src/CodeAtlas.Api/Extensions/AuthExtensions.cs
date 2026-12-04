using System.Net;
using System.Net.Sockets;
using System.Threading.RateLimiting;
using CodeAtlas.Api.Middleware;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Auth;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace CodeAtlas.Api.Extensions;

public static class RateLimitPolicies
{
    /// <summary>
    /// Login: <c>RateLimiting:AuthPermitsPerMinute</c> per IP (IPv6 per /64), and at most
    /// <c>RateLimiting:AuthGlobalPermitsPerMinute</c> from all IPs together, so many addresses cannot keep guessing.
    /// </summary>
    public const string Auth = "auth";

    /// <summary>Refresh, logout and me: <c>RateLimiting:SessionPermitsPerMinute</c> per IP.</summary>
    public const string Session = "session";
}

public static class AuthExtensions
{
    /// <summary>JWT bearer auth whose 401/403 answers use the envelope, plus per-IP rate limits for the auth endpoints.</summary>
    public static IServiceCollection AddJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
        services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((bearer, jwtOptions) =>
            {
                var jwt = jwtOptions.Value;
                bearer.MapInboundClaims = false;
                bearer.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidIssuer = jwt.Issuer,
                    ValidAudience = jwt.Audience,
                    IssuerSigningKey = AuthService.KeyFrom(jwt),
                    ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                    ClockSkew = TimeSpan.FromSeconds(30),
                };
                bearer.Events = new JwtBearerEvents
                {
                    OnChallenge = context =>
                    {
                        context.HandleResponse();
                        return ApiExceptionMiddleware.WriteAsync(context.HttpContext, 401, ErrorCodes.Unauthorized, "Sign in to use this endpoint.");
                    },
                    OnForbidden = context =>
                        ApiExceptionMiddleware.WriteAsync(context.HttpContext, 403, ErrorCodes.Forbidden, "You cannot use this endpoint."),
                };
            });
        services.AddAuthorization();

        var authPermits = configuration.GetValue("RateLimiting:AuthPermitsPerMinute", 10);
        var sessionPermits = configuration.GetValue("RateLimiting:SessionPermitsPerMinute", 60);
        var authGlobalPermits = configuration.GetValue("RateLimiting:AuthGlobalPermitsPerMinute", 30);
        services.AddRateLimiter(limiter =>
        {
            limiter.AddPolicy(RateLimitPolicies.Auth, context => RateLimitPartition.GetFixedWindowLimiter(
                ClientKey(context.Connection.RemoteIpAddress),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = authPermits, Window = TimeSpan.FromMinutes(1) }));
            limiter.AddPolicy(RateLimitPolicies.Session, context => RateLimitPartition.GetFixedWindowLimiter(
                ClientKey(context.Connection.RemoteIpAddress),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = sessionPermits, Window = TimeSpan.FromMinutes(1) }));
            // Runs as well as the endpoint policy: one shared login bucket for every address (a lockout is a minute at most).
            limiter.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                context.GetEndpoint()?.Metadata.GetMetadata<EnableRateLimitingAttribute>()?.PolicyName == RateLimitPolicies.Auth
                    ? RateLimitPartition.GetFixedWindowLimiter(
                        "login-all", _ => new FixedWindowRateLimiterOptions { PermitLimit = authGlobalPermits, Window = TimeSpan.FromMinutes(1) })
                    : RateLimitPartition.GetNoLimiter("other"));
            limiter.OnRejected = (context, _) => new ValueTask(ApiExceptionMiddleware.WriteAsync(
                context.HttpContext, 429, ErrorCodes.TooManyRequests, "Too many attempts. Try again in a minute."));
        });

        return services;
    }

    /// <summary>The rate-limit key for an address: IPv4 as is, IPv6 by its /64 (one subscriber's whole range).</summary>
    public static string ClientKey(IPAddress? address)
    {
        if (address is null)
        {
            return "unknown";
        }

        if (address.IsIPv4MappedToIPv6)
        {
            return address.MapToIPv4().ToString();
        }

        if (address.AddressFamily != AddressFamily.InterNetworkV6)
        {
            return address.ToString();
        }

        var bytes = address.GetAddressBytes();
        Array.Clear(bytes, 8, 8);
        return new IPAddress(bytes) + "/64";
    }
}
