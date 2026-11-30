using System.Globalization;
using CodeAtlas.Application.Common.Context;
using Microsoft.IdentityModel.JsonWebTokens;

namespace CodeAtlas.Api.Infrastructure;

/// <summary>
/// Audit identity for the current HTTP request. The user id comes only from the validated JWT
/// (<c>sub</c>), never from the body or query. The IP is the connection address after the
/// forwarded-headers middleware has applied trusted proxy headers.
/// </summary>
public sealed class HttpRequestContext(IHttpContextAccessor accessor) : IRequestContext
{
    public int? UserId
    {
        get
        {
            var sub = accessor.HttpContext?.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            return int.TryParse(sub, NumberStyles.None, CultureInfo.InvariantCulture, out var id) ? id : null;
        }
    }

    public string? DeviceName
    {
        get
        {
            var agent = accessor.HttpContext?.Request.Headers.UserAgent.ToString();
            return string.IsNullOrWhiteSpace(agent) ? null : agent;
        }
    }

    public string? IPAddress => accessor.HttpContext?.Connection.RemoteIpAddress?.ToString();
}
