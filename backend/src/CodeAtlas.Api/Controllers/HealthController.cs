using CodeAtlas.Application.Common.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

public sealed record HealthStatus(string Status, string Version);

[Route("api/[controller]")]
public sealed class HealthController : ApiControllerBase
{
    // Anonymous: load balancers and uptime checks call it without a token. Reveals nothing but the version.
    [HttpGet]
    [AllowAnonymous]
    public ActionResult<ApiResponse<HealthStatus>> Get() =>
        Envelope(new HealthStatus("ok", typeof(HealthController).Assembly.GetName().Version?.ToString() ?? "0.0.0"));
}
