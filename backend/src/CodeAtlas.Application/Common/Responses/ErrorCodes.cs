namespace CodeAtlas.Application.Common.Responses;

/// <summary>Values of <c>error.type</c>. Clients branch on these, so they never change meaning.</summary>
public static class ErrorCodes
{
    public const string None = "NONE";
    public const string ValidationError = "VALIDATION_ERROR";
    public const string InvalidSort = "INVALID_SORT";
    public const string NotFound = "NOT_FOUND";
    public const string Conflict = "CONFLICT";
    public const string InUse = "IN_USE";
    public const string Unauthorized = "UNAUTHORIZED";
    public const string Forbidden = "FORBIDDEN";
    public const string FileTooLarge = "FILE_TOO_LARGE";
    public const string RequestTooLarge = "REQUEST_TOO_LARGE";
    public const string UnsupportedFileType = "UNSUPPORTED_FILE_TYPE";
    public const string TooManyRequests = "TOO_MANY_REQUESTS";
    public const string ExecutionDisabled = "EXECUTION_DISABLED";
    public const string SystemError = "SYSTEM_ERROR";
}
