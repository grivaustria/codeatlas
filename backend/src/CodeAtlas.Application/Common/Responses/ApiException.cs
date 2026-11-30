namespace CodeAtlas.Application.Common.Responses;

/// <summary>
/// A failure with a safe, client-facing message. The exception middleware turns it into the
/// standard envelope; any other exception becomes a generic <c>SYSTEM_ERROR</c>.
/// </summary>
public sealed class ApiException(int statusCode, string type, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;

    public string Type { get; } = type;

    public static ApiException NotFound(string what) =>
        new(404, ErrorCodes.NotFound, what + " was not found.");

    public static ApiException Validation(string message) =>
        new(400, ErrorCodes.ValidationError, message);

    public static ApiException Conflict(string message, string type = ErrorCodes.Conflict) =>
        new(409, type, message);
}
