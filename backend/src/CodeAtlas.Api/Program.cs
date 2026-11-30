using CodeAtlas.Api.Extensions;
using CodeAtlas.Api.Infrastructure;
using CodeAtlas.Api.Middleware;
using CodeAtlas.Application;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Infrastructure;
using CodeAtlas.Infrastructure.Persistence;
using Serilog;

// "migrate": apply migrations, seed reference data and the owner account, then exit (CI runs it before a deploy).
var migrateOnly = args.Contains("migrate", StringComparer.OrdinalIgnoreCase);

var builder = WebApplication.CreateBuilder(args);

// Container hosts send traffic to $PORT.
if (Environment.GetEnvironmentVariable("PORT") is { Length: > 0 } port)
{
    builder.WebHost.UseUrls("http://0.0.0.0:" + port);
}

// Local runs work without setup: with no Jwt:SigningKey, Development makes a random one for this
// run (sign-ins end when the API restarts). Every other environment requires a real key.
if (builder.Environment.IsDevelopment() && string.IsNullOrWhiteSpace(builder.Configuration["Jwt:SigningKey"]))
{
    builder.Configuration["Jwt:SigningKey"] = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48));
}

builder.Host.UseSerilog((context, logger) => logger.ReadFrom.Configuration(context.Configuration));

// JSON endpoints are small; an upload endpoint raises this with [RequestSizeLimit].
builder.WebHost.ConfigureKestrel(kestrel => kestrel.Limits.MaxRequestBodySize = 1024 * 1024);

builder.Services.AddApplication(builder.Configuration);
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<IRequestContext, HttpRequestContext>();

builder.Services.AddJwtAuthentication(builder.Configuration);
builder.Services.AddWebApi(builder.Configuration);
builder.Services.AddSwagger();

var app = builder.Build();

app.UseForwardedHeaders();
app.UseSerilogRequestLogging(); // outermost, so it logs the final status after error handling
app.UseMiddleware<ApiExceptionMiddleware>();
app.UseMiddleware<SecurityHeadersMiddleware>();

// Swagger is on locally; elsewhere only with Swagger:Enabled=true. Protected endpoints still need a JWT.
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI(ui => ui.DocumentTitle = "CodeAtlas API");
}

if (!app.Environment.IsDevelopment())
{
    // TLS usually ends at the host or proxy; requests reach Kestrel over plain HTTP, so no redirect here.
    app.UseHsts();
}

app.UseRouting();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();

if (migrateOnly)
{
    await DatabaseInitializer.InitializeAsync(app.Services, migrateAndSeed: true);
    return;
}

await DatabaseInitializer.InitializeAsync(app.Services);
await app.RunAsync();

/// <summary>Entry point; public so integration tests can host the app.</summary>
public partial class Program;
