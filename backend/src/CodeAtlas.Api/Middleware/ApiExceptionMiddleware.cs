using System.Text.Json;
using CodeAtlas.Application.Common.Responses;

namespace CodeAtlas.Api.Middleware;

/// <summary>
/// Converts exceptions into the standard envelope. <see cref="ApiException"/> messages are safe to
/// show; anything else is logged and returned as a generic <c>SYSTEM_ERROR</c> with no detail.
/// </summary>
public sealed partial class ApiExceptionMiddleware(RequestDelegate next, ILogger<ApiExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (ApiException ex)
        {
            await WriteAsync(context, ex.StatusCode, ex.Type, ex.Message);
        }
        catch (BadHttpRequestException ex) when (ex.StatusCode == StatusCodes.Status413PayloadTooLarge)
        {
            await WriteAsync(context, ex.StatusCode, ErrorCodes.RequestTooLarge, "The request body is too large.");
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // Client went away; nothing to write.
        }
#pragma warning disable CA1031 // Last-chance handler: every other failure becomes SYSTEM_ERROR.
        catch (Exception ex)
#pragma warning restore CA1031
        {
            LogUnhandled(logger, ex, context.TraceIdentifier);
            await WriteAsync(
                context,
                StatusCodes.Status500InternalServerError,
                ErrorCodes.SystemError,
                "Something went wrong. Quote request id " + context.TraceIdentifier + " when reporting it.");
        }
    }

    public static Task WriteAsync(HttpContext context, int status, string type, string message)
    {
        if (context.Response.HasStarted)
        {
            return Task.CompletedTask;
        }

        context.Response.Clear();
        context.Response.StatusCode = status;
        context.Response.ContentType = "application/json";
        var body = ApiResponses.Fail(type, message, context.TraceIdentifier);
        return context.Response.WriteAsync(JsonSerializer.Serialize(body, JsonSerializerOptions.Web));
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Unhandled exception for request {RequestId}.")]
    private static partial void LogUnhandled(ILogger logger, Exception exception, string requestId);
}

/// <summary>Baseline response headers for a JSON API.</summary>
public sealed class SecurityHeadersMiddleware(RequestDelegate next)
{
    public Task InvokeAsync(HttpContext context)
    {
        context.Response.Headers.XContentTypeOptions = "nosniff";
        context.Response.Headers.XFrameOptions = "DENY";
        context.Response.Headers["Referrer-Policy"] = "no-referrer";
        return next(context);
    }
}
