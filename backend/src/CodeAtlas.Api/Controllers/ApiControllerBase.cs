using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Responses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CodeAtlas.Api.Controllers;

/// <summary>
/// Wraps results in the standard envelope. Every endpoint requires a signed-in caller unless the
/// action opts out with <c>[AllowAnonymous]</c> (record why next to it).
/// </summary>
[ApiController]
[Authorize]
[Produces("application/json")]
public abstract class ApiControllerBase : ControllerBase
{
    protected string RequestId => HttpContext.TraceIdentifier;

    protected ActionResult<ApiResponse<T>> Envelope<T>(T data) => Ok(ApiResponses.Success(data, RequestId));

    protected ActionResult<ApiResponse<T>> Created<T>(T data) =>
        StatusCode(StatusCodes.Status201Created, ApiResponses.Success(data, RequestId));

    protected ActionResult<ApiResponse<IReadOnlyList<T>>> Paged<T>(PagedResult<T> page, string sort, IReadOnlyDictionary<string, string> filters) =>
        Ok(ApiResponses.Paged(page, RequestId, sort, filters));

    /// <summary>An error envelope returned rather than thrown, for expected outcomes on busy paths (rejected uploads).</summary>
    protected JsonResult Failure(ApiException problem) =>
        new(ApiResponses.Fail(problem.Type, problem.Message, RequestId)) { StatusCode = problem.StatusCode };
}
