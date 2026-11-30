using System.Threading.RateLimiting;
using CodeAtlas.Api.Middleware;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Auth;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace CodeAtlas.Api.Extensions;

public static class RateLimitPolicies
{
    /// <summary>Login: <c>RateLimiting:AuthPermitsPerMinute</c> per IP.</summary>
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
        services.AddRateLimiter(limiter =>
        {
            limiter.AddPolicy(RateLimitPolicies.Auth, context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = authPermits, Window = TimeSpan.FromMinutes(1) }));
            limiter.AddPolicy(RateLimitPolicies.Session, context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = sessionPermits, Window = TimeSpan.FromMinutes(1) }));
            limiter.OnRejected = (context, _) => new ValueTask(ApiExceptionMiddleware.WriteAsync(
                context.HttpContext, 429, ErrorCodes.TooManyRequests, "Too many attempts. Try again in a minute."));
        });

        return services;
    }
}
