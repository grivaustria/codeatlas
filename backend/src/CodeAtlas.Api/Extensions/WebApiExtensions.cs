using System.Net;
using CodeAtlas.Api.Infrastructure;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Infrastructure.Retention;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ApplicationModels;
using Microsoft.OpenApi;

namespace CodeAtlas.Api.Extensions;

public static class WebApiExtensions
{
    /// <summary>Controllers with camelCase routes and query names, the envelope for validation errors, CORS and forwarded headers.</summary>
    public static IServiceCollection AddWebApi(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<ForwardedHeadersOptions>(forwarded =>
        {
            // Only trust X-Forwarded-For from configured proxies, so IPAddress cannot be spoofed.
            forwarded.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;

            // Behind a platform proxy whose addresses are not published, set ForwardedHeaders__TrustAllProxies=true there only.
            if (configuration.GetValue<bool>("ForwardedHeaders:TrustAllProxies"))
            {
                forwarded.KnownIPNetworks.Clear();
                forwarded.KnownProxies.Clear();
            }

            // How many proxy hops append to X-Forwarded-For: the client is that many entries from the right, so a
            // value the client sent itself further left is ignored. Set it to the platform's real hop count (one on a
            // single load balancer); too high lets clients choose their IP, too low makes every visitor one proxy IP.
            forwarded.ForwardLimit = configuration.GetValue("ForwardedHeaders:ForwardLimit", 1);

            foreach (var proxy in configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>() ?? [])
            {
                forwarded.KnownProxies.Add(IPAddress.Parse(proxy));
            }
        });

        var allowedOrigins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
        services.AddCors(cors => cors.AddDefaultPolicy(policy => policy
            .WithOrigins(allowedOrigins)
            .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
            .WithHeaders("Authorization", "Content-Type")));

        services.AddControllers(mvc =>
            {
                mvc.Conventions.Add(new RouteTokenTransformerConvention(new CamelCaseRouteTransformer()));
                mvc.ModelMetadataDetailsProviders.Add(new CamelCaseQueryBindingMetadataProvider());
            })
            // The JSON reader's own messages name internal types ("could not be converted to …LoginRequest"):
            // clients get "Invalid value." with the JSON path instead.
            .AddJsonOptions(json => json.AllowInputFormatterExceptionMessages = false)
            .ConfigureApiBehaviorOptions(api => api.InvalidModelStateResponseFactory = context =>
            {
                var messages = context.ModelState
                    .Where(entry => entry.Value?.Errors.Count > 0)
                    .Select(entry => (entry.Key.Length > 0 ? entry.Key + ": " : string.Empty)
                        + string.Join(" ", entry.Value!.Errors.Select(e => string.IsNullOrEmpty(e.ErrorMessage) ? "Invalid value." : e.ErrorMessage)));
                return new BadRequestObjectResult(ApiResponses.Fail(ErrorCodes.ValidationError, string.Join(" | ", messages), context.HttpContext.TraceIdentifier));
            });

        services.AddPublicRateLimit(configuration);

        // One-month retention of logs and audit network data (D-55), run by the API only (not the worker).
        services.Configure<RetentionOptions>(configuration.GetSection(RetentionOptions.Section));
        services.AddScoped<RetentionService>();
        services.AddHostedService<RetentionHostedService>();

        return services;
    }

    public static IServiceCollection AddSwagger(this IServiceCollection services)
    {
        services.AddEndpointsApiExplorer();
        services.AddSwaggerGen(swagger =>
        {
            swagger.SwaggerDoc("v1", new OpenApiInfo { Title = "CodeAtlas API", Version = "v1" });
            swagger.CustomSchemaIds(type => type.FullName?.Replace("CodeAtlas.", string.Empty, StringComparison.Ordinal).Replace('+', '.'));
            swagger.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description = "Access token from POST /api/auth/login.",
            });
            swagger.AddSecurityRequirement(document => new OpenApiSecurityRequirement
            {
                [new OpenApiSecuritySchemeReference("Bearer", document)] = [],
            });
        });
        return services;
    }
}
