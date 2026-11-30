using CodeAtlas.Api.Extensions;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CodeAtlas.Api.Controllers;

[Route("api/[controller]")]
[EnableRateLimiting(RateLimitPolicies.Session)]
public sealed class AuthController(AuthService auth, IRequestContext request) : ApiControllerBase
{
    // Anonymous by necessity: these endpoints are how a caller obtains a token. Login is rate limited
    // strictly (it is where passwords are guessed); refresh and logout need a valid refresh token.
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    public async Task<ActionResult<ApiResponse<TokenPair>>> Login(LoginRequest body, CancellationToken cancellationToken) =>
        Envelope(await auth.LoginAsync(body.UserName, body.Password, cancellationToken));

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<TokenPair>>> Refresh(RefreshRequest body, CancellationToken cancellationToken) =>
        Envelope(await auth.RefreshAsync(body.RefreshToken, cancellationToken));

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<bool>>> Logout(RefreshRequest body, CancellationToken cancellationToken)
    {
        await auth.LogoutAsync(body.RefreshToken, cancellationToken);
        return Envelope(true);
    }

    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<CurrentUser>>> Me(CancellationToken cancellationToken) =>
        Envelope(await auth.GetCurrentAsync(request.UserId, cancellationToken));
}
