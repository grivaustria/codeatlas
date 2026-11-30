namespace CodeAtlas.Application.Common.Files;

/// <summary>
/// Where file bytes live. Store <see cref="Provider"/> with each file record so another backend
/// (blob storage, S3) can be added later without a schema change.
/// </summary>
public interface IFileStorage
{
    string Provider { get; }

    /// <summary>Saves the bytes and returns the provider-relative storage path.</summary>
    Task<string> SaveAsync(string storedFileName, ReadOnlyMemory<byte> content, CancellationToken cancellationToken);

    Task<Stream?> OpenReadAsync(string storagePath, CancellationToken cancellationToken);
}

public sealed class StorageOptions
{
    public const string Section = "Storage";

    /// <summary>Root folder for the local provider. Relative paths resolve against the content root.</summary>
    public string LocalRoot { get; set; } = "App_Data/files";
}
