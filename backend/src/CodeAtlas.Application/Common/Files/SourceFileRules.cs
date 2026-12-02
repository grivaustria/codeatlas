using System.Text;

namespace CodeAtlas.Application.Common.Files;

/// <summary>
/// Which uploaded files count as source (NFR-SEC-02, D-45): a known source or text extension and valid UTF-8
/// without NUL bytes. Anything else is binary or unknown and never stored. <see cref="FileRules"/> stays the
/// rule set for image and document uploads.
/// </summary>
public static class SourceFileRules
{
    private static readonly HashSet<string> ExtraExtensions = new(StringComparer.OrdinalIgnoreCase) { ".txt" };

    private static readonly HashSet<string> ArchiveExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".zip", ".tar", ".gz", ".tgz", ".bz2", ".xz", ".7z", ".rar", ".jar", ".war", ".nupkg",
    };

    /// <summary>Folder names whose content is generated or private and never imported (skipped with a warning).</summary>
    private static readonly HashSet<string> IgnoredFolders = new(StringComparer.OrdinalIgnoreCase)
    {
        ".git", "node_modules", "bin", "obj", "dist", "build", ".vs", ".idea", "__pycache__",
    };

    private static readonly UTF8Encoding StrictUtf8 = new(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true);

    /// <summary>
    /// Conventional licence and notice files, usually without an extension. Kept as text so their notices are never
    /// dropped on import (legal programme Phase 3b); still subject to the UTF-8 and size rules.
    /// </summary>
    private static readonly HashSet<string> LicenseFileNames = new(StringComparer.OrdinalIgnoreCase)
    {
        "LICENSE", "LICENCE", "COPYING", "NOTICE",
    };

    /// <summary>True when the path's extension is a source or text type the library stores, or it is a licence file.</summary>
    public static bool IsSourcePath(string path)
    {
        if (LicenseFileNames.Contains(path[(path.LastIndexOf('/') + 1)..]))
        {
            return true;
        }

        var extension = Extension(path);
        return extension.Length > 0 && (LanguageMap.FromPath(path) != LanguageMap.PlainText || ExtraExtensions.Contains(extension));
    }

    public static bool IsArchivePath(string path) => ArchiveExtensions.Contains(Extension(path));

    /// <summary>True when any folder of the path is one that is never imported (<c>node_modules</c>, <c>.git</c>, …).</summary>
    public static bool IsInIgnoredFolder(string path)
    {
        var segments = path.Split('/');
        return segments.Take(segments.Length - 1).Any(IgnoredFolders.Contains);
    }

    /// <summary>Decodes <paramref name="bytes"/> as strict UTF-8 (a leading BOM is dropped); null for binary content.</summary>
    public static string? DecodeText(ReadOnlySpan<byte> bytes)
    {
        if (bytes.StartsWith((ReadOnlySpan<byte>)[0xEF, 0xBB, 0xBF]))
        {
            bytes = bytes[3..];
        }

        if (bytes.Contains((byte)0))
        {
            return null;
        }

        try
        {
            return StrictUtf8.GetString(bytes);
        }
        catch (DecoderFallbackException)
        {
            return null;
        }
    }

    private static string Extension(string path)
    {
        var dot = path.LastIndexOf('.');
        var slash = path.LastIndexOf('/');
        return dot <= slash + 1 ? string.Empty : path[dot..];
    }
}
