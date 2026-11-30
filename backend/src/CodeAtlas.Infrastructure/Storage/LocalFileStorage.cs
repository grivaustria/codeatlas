using CodeAtlas.Application.Common.Files;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Infrastructure.Storage;

/// <summary>Stores files flat under one root folder, named by a server-generated <c>{Uid}.{ext}</c>.</summary>
public sealed class LocalFileStorage(IOptions<StorageOptions> options, string contentRoot) : IFileStorage
{
    private readonly string root = Path.GetFullPath(Path.Combine(contentRoot, options.Value.LocalRoot));

    public string Provider => "local";

    public async Task<string> SaveAsync(string storedFileName, ReadOnlyMemory<byte> content, CancellationToken cancellationToken)
    {
        Directory.CreateDirectory(root);
        var path = Resolve(storedFileName);
        await File.WriteAllBytesAsync(path, content.ToArray(), cancellationToken);
        return storedFileName;
    }

    public Task<Stream?> OpenReadAsync(string storagePath, CancellationToken cancellationToken)
    {
        var path = Resolve(storagePath);
        Stream? stream = File.Exists(path)
            ? new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true)
            : null;
        return Task.FromResult(stream);
    }

    // Stored names are generated server-side, but never let a path escape the root.
    private string Resolve(string relative)
    {
        var full = Path.GetFullPath(Path.Combine(root, relative));
        if (!full.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Storage path escapes the storage root.");
        }

        return full;
    }
}
