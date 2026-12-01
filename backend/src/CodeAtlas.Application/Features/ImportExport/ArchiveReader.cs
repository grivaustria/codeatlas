using System.IO.Compression;
using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Application.Features.Versions;

namespace CodeAtlas.Application.Features.ImportExport;

/// <summary>A text entry read from an upload: its normalised path and content.</summary>
public sealed record UploadEntry(string Path, string Content);

/// <summary>What a ZIP yielded: the source entries plus a warning per entry that was skipped.</summary>
public sealed record ArchiveContent(IReadOnlyList<UploadEntry> Entries, IReadOnlyList<string> Warnings);

/// <summary>
/// Reads a ZIP upload in memory only (D-45, NFR-SEC-02). An archive that tries anything unsafe is rejected
/// outright with a 400: too many entries, too much data once decompressed (counted while reading, never taken
/// from the header), a suspicious compression ratio, a path that climbs out (<c>..</c>, absolute, drive letter,
/// backslash), a symlink or a nested archive. Entries that are merely unusable (unknown type, binary content,
/// generated folders, unsupported characters) are skipped with a warning. Nothing is written to disk.
/// </summary>
public static class ArchiveReader
{
    public const long MaxUploadBytes = 10 * 1024 * 1024;
    public const int MaxEntries = 500;
    public const long MaxTotalBytes = 20 * 1024 * 1024;
    public const int MaxRatio = 100;

    /// <summary>Entries smaller than this are not ratio-checked: tiny files of repeated text compress very well.</summary>
    private const int RatioFloorBytes = 64 * 1024;

    private const int UnixFileTypeMask = 0xF000;
    private const int UnixSymlink = 0xA000;

    public static ArchiveContent Read(Stream zip)
    {
        try
        {
            using var archive = new ZipArchive(zip, ZipArchiveMode.Read, leaveOpen: true);
            if (archive.Entries.Count > MaxEntries)
            {
                throw Reject("it has more than " + MaxEntries + " entries.");
            }

            var entries = new List<UploadEntry>();
            var warnings = new List<string>();
            long total = 0;
            foreach (var entry in archive.Entries)
            {
                var path = SafePath(entry);
                if (path is null)
                {
                    continue; // A folder entry.
                }

                var text = ReadEntry(entry, path, ref total, warnings);
                if (text is not null)
                {
                    entries.Add(new UploadEntry(path, text));
                }
            }

            return new ArchiveContent(entries, warnings);
        }
        catch (InvalidDataException)
        {
            throw Reject("it is not a valid ZIP file (or it is encrypted).");
        }
    }

    /// <summary>The entry's path once proven safe; null for folder entries. Throws for anything that climbs out.</summary>
    private static string? SafePath(ZipArchiveEntry entry)
    {
        var raw = entry.FullName;
        if (raw.Contains('\\', StringComparison.Ordinal))
        {
            throw Reject("the entry '" + Shown(raw) + "' uses a backslash in its path.");
        }

        if (raw.StartsWith('/') || (raw.Length >= 2 && raw[1] == ':'))
        {
            throw Reject("the entry '" + Shown(raw) + "' has an absolute path.");
        }

        if (raw.Split('/').Any(segment => segment == ".."))
        {
            throw Reject("the entry '" + Shown(raw) + "' climbs out of the archive ('..').");
        }

        if (((entry.ExternalAttributes >> 16) & UnixFileTypeMask) == UnixSymlink)
        {
            throw Reject("the entry '" + Shown(raw) + "' is a symbolic link.");
        }

        if (raw.EndsWith('/'))
        {
            return null;
        }

        if (SourceFileRules.IsArchivePath(raw))
        {
            throw Reject("the entry '" + Shown(raw) + "' is another archive; nested archives are not imported.");
        }

        return raw;
    }

    private static string? ReadEntry(ZipArchiveEntry entry, string path, ref long total, List<string> warnings)
    {
        if (SourceFileRules.IsInIgnoredFolder(path))
        {
            warnings.Add(path + ": skipped (generated or tool folder).");
            return null;
        }

        if (!SourceFileRules.IsSourcePath(path))
        {
            warnings.Add(path + ": skipped (not a source file type).");
            return null;
        }

        if (AssetPath.Check(path, out _) is { } problem)
        {
            warnings.Add(path + ": skipped (" + problem + ")");
            return null;
        }

        // The declared ratio rejects a bomb before any byte is inflated; a header that understates the size cannot
        // help, because decompression stops at the declared length, and the measured ratio is checked while reading.
        if (entry.Length > RatioFloorBytes && entry.Length > Math.Max(1, entry.CompressedLength) * MaxRatio)
        {
            throw Reject("the entry '" + Shown(path) + "' expands suspiciously (compression ratio over " + MaxRatio + ").");
        }

        var bytes = ReadCapped(entry, path, ref total);
        if (bytes is null)
        {
            warnings.Add(path + ": skipped (larger than " + (VersionSnapshot.MaxFileBytes / 1024) + " KB).");
            return null;
        }

        var text = SourceFileRules.DecodeText(bytes);
        if (text is null)
        {
            warnings.Add(path + ": skipped (binary content).");
        }

        return text;
    }

    /// <summary>
    /// Decompresses at most one byte past the per-file limit, counting real bytes against the archive total and
    /// the ratio limit. Returns null when the file is over the per-file limit.
    /// </summary>
    private static byte[]? ReadCapped(ZipArchiveEntry entry, string path, ref long total)
    {
        var limit = VersionSnapshot.MaxFileBytes + 1;
        var buffer = new byte[81920];
        using var output = new MemoryStream();
        using var input = entry.Open();
        int read;
        while ((read = input.Read(buffer, 0, (int)Math.Min(buffer.Length, limit - output.Length))) > 0)
        {
            output.Write(buffer, 0, read);
            total += read;
            if (total > MaxTotalBytes)
            {
                throw Reject("it holds more than " + (MaxTotalBytes / 1024 / 1024) + " MB once decompressed.");
            }

            if (output.Length > RatioFloorBytes && output.Length > Math.Max(1, entry.CompressedLength) * MaxRatio)
            {
                throw Reject("the entry '" + Shown(path) + "' expands suspiciously (compression ratio over " + MaxRatio + ").");
            }

            if (output.Length >= limit)
            {
                return null;
            }
        }

        return output.ToArray();
    }

    private static ApiException Reject(string reason) => ApiException.Validation("The archive was rejected: " + reason);

    /// <summary>Entry names are untrusted: cut them short in messages.</summary>
    private static string Shown(string name) => name.Length <= 120 ? name : name[..120] + "…";
}
