using System.Text.Json.Serialization;

namespace CodeAtlas.Application.Common.Responses;

/// <summary>The envelope every endpoint returns: <c>{ data, error, meta }</c>.</summary>
public sealed class ApiResponse<T>
{
    public T? Data { get; init; }

    public required ApiError Error { get; init; }

    public required ApiMeta Meta { get; init; }
}

public sealed record ApiError(string Type, string Message)
{
    public static readonly ApiError None = new(ErrorCodes.None, "No error");
}

public sealed class ApiMeta
{
    public required DateTime Timestamp { get; init; }

    public required string RequestId { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? Page { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? PageSize { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? TotalCount { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public int? TotalPages { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? Sort { get; init; }

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IReadOnlyDictionary<string, string>? Filters { get; init; }
}
