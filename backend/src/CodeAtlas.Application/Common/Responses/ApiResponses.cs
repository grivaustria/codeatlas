using CodeAtlas.Application.Common.Paging;

namespace CodeAtlas.Application.Common.Responses;

public static class ApiResponses
{
    public static ApiResponse<T> Success<T>(T data, string requestId) => new()
    {
        Data = data,
        Error = ApiError.None,
        Meta = new ApiMeta { Timestamp = DateTime.UtcNow, RequestId = requestId },
    };

    public static ApiResponse<IReadOnlyList<T>> Paged<T>(
        PagedResult<T> page,
        string requestId,
        string sort,
        IReadOnlyDictionary<string, string> filters) => new()
    {
        Data = page.Items,
        Error = ApiError.None,
        Meta = new ApiMeta
        {
            Timestamp = DateTime.UtcNow,
            RequestId = requestId,
            Page = page.Page,
            PageSize = page.PageSize,
            TotalCount = page.TotalCount,
            TotalPages = page.TotalPages,
            Sort = sort,
            Filters = filters,
        },
    };

    public static ApiResponse<object> Fail(string type, string message, string requestId) => new()
    {
        Data = null,
        Error = new ApiError(type, message),
        Meta = new ApiMeta { Timestamp = DateTime.UtcNow, RequestId = requestId },
    };
}
