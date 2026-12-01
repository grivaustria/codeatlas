using CodeAtlas.Application.Common.Responses;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace CodeAtlas.Api.Infrastructure;

/// <summary>
/// Answers 413 <c>REQUEST_TOO_LARGE</c> before model binding when an upload declares a length over
/// <paramref name="maxBytes"/>. Without it the form reader fails inside binding and the caller sees a vague 400.
/// Pair it with <c>[RequestSizeLimit]</c> and <c>[RequestFormLimits]</c>, which cut off a body sent without a length.
/// </summary>
[AttributeUsage(AttributeTargets.Method)]
public sealed class UploadLimitAttribute(long maxBytes) : Attribute, IResourceFilter
{
    public void OnResourceExecuting(ResourceExecutingContext context)
    {
        var http = context.HttpContext;
        if (http.Request.ContentLength > maxBytes)
        {
            context.Result = new JsonResult(ApiResponses.Fail(
                ErrorCodes.RequestTooLarge, "Uploads must be " + (maxBytes / 1024 / 1024) + " MB or smaller.", http.TraceIdentifier))
            {
                StatusCode = StatusCodes.Status413PayloadTooLarge,
            };
        }
    }

    public void OnResourceExecuted(ResourceExecutedContext context)
    {
    }
}
