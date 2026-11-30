namespace CodeAtlas.Application.Common.Context;

public static class RequestContextExtensions
{
    /// <summary>
    /// True when the caller presented a valid token. CodeAtlas has a single owner account (D-01), so a
    /// signed-in caller is the owner; anonymous callers only ever see active, Public data.
    /// </summary>
    public static bool IsSignedIn(this IRequestContext request) => request.UserId is not null;
}
