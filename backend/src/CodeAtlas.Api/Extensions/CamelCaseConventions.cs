using CodeAtlas.Application.Common.Paging;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;

namespace CodeAtlas.Api.Extensions;

/// <summary>Turns the <c>[controller]</c> route token into camelCase: <c>AssetTypes</c> → <c>assetTypes</c>.</summary>
public sealed class CamelCaseRouteTransformer : IOutboundParameterTransformer
{
    public string? TransformOutbound(object? value) => value is string text ? ToCamelCase(text) : null;

    public static string ToCamelCase(string text) =>
        string.IsNullOrEmpty(text) ? text : char.ToLowerInvariant(text[0]) + text[1..];
}

/// <summary>
/// Binds every <see cref="PagedQuery"/> property from a camelCase query-string key
/// (<c>pageSize</c>, <c>isActive</c>), which is also the name Swagger documents.
/// </summary>
public sealed class CamelCaseQueryBindingMetadataProvider : IBindingMetadataProvider
{
    public void CreateBindingMetadata(BindingMetadataProviderContext context)
    {
        var key = context.Key;
        var isQueryProperty = key.MetadataKind == ModelMetadataKind.Property
            && key.ContainerType is not null
            && typeof(PagedQuery).IsAssignableFrom(key.ContainerType)
            && key.Name is not null;
        if (isQueryProperty && context.BindingMetadata.BinderModelName is null)
        {
            context.BindingMetadata.BinderModelName = CamelCaseRouteTransformer.ToCamelCase(key.Name!);
        }
    }
}
