using System.Text;
using System.Text.RegularExpressions;
using CodeAtlas.Application.Common.Responses;

namespace CodeAtlas.Application.Common.Files;

/// <summary>One accepted file type: its extension, the MIME type it is served as, and its kind.</summary>
public sealed record AllowedFileType(string Extension, string ContentType, string Kind);

/// <summary>
/// Upload rules: at most <see cref="MaxBytes"/> and only the types in <see cref="Allowed"/>. A file
/// must match on extension, declared MIME type <b>and</b> its leading bytes, so a renamed executable
/// is rejected. SVGs that can run script are rejected. Change the list per project; keep the checks.
/// </summary>
public static partial class FileRules
{
    public const long MaxBytes = 4 * 1024 * 1024;

    /// <summary>Room for multipart boundaries and the small form fields sent with the file.</summary>
    public const long MaxRequestBytes = MaxBytes + (64 * 1024);

    public const string KindImage = "image";
    public const string KindDocument = "document";

    public static readonly IReadOnlyList<AllowedFileType> Allowed =
    [
        new(".pdf", "application/pdf", KindDocument),
        new(".png", "image/png", KindImage),
        new(".jpg", "image/jpeg", KindImage),
        new(".jpeg", "image/jpeg", KindImage),
        new(".webp", "image/webp", KindImage),
        new(".svg", "image/svg+xml", KindImage),
    ];

    /// <summary>Validates size, extension, MIME type and content. Throws a 400/413/415 <see cref="ApiException"/>.</summary>
    public static AllowedFileType Validate(string fileName, string? declaredContentType, ReadOnlySpan<byte> content)
    {
        var (type, problem) = Check(fileName, declaredContentType, content);
        return problem is null ? type! : throw problem;
    }

    /// <summary>Like <see cref="Validate"/>, but returns the problem: a rejected upload is an expected outcome.</summary>
    public static (AllowedFileType? Type, ApiException? Problem) Check(
        string fileName, string? declaredContentType, ReadOnlySpan<byte> content)
    {
        if (content.Length == 0)
        {
            return (null, ApiException.Validation("The file is empty."));
        }

        if (content.Length > MaxBytes)
        {
            return (null, TooLarge());
        }

        var extension = Path.GetExtension(fileName).ToLowerInvariant();
        var type = Allowed.FirstOrDefault(t => t.Extension == extension);
        if (type is null)
        {
            return (null, Unsupported("File type '" + extension + "' is not allowed."));
        }

        var declared = (declaredContentType ?? string.Empty).Split(';')[0].Trim();
        if (!string.Equals(declared, type.ContentType, StringComparison.OrdinalIgnoreCase))
        {
            return (null, Unsupported("Content type '" + declared + "' does not match a " + extension + " file."));
        }

        return ContentMatches(type, content)
            ? (type, null)
            : (null, Unsupported("The file content is not a valid " + extension + " file."));
    }

    public static ApiException TooLarge() =>
        new(413, ErrorCodes.FileTooLarge, "Files must be " + (MaxBytes / 1024 / 1024) + " MB or smaller.");

    private static ApiException Unsupported(string message) =>
        new(415, ErrorCodes.UnsupportedFileType, message);

    private static bool ContentMatches(AllowedFileType type, ReadOnlySpan<byte> content) =>
        type.Extension switch
        {
            ".pdf" => content.StartsWith("%PDF-"u8),
            ".png" => content.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }),
            ".jpg" or ".jpeg" => content.StartsWith(new byte[] { 0xFF, 0xD8, 0xFF }),
            ".webp" => content.Length > 12 && content[..4].SequenceEqual("RIFF"u8) && content[8..12].SequenceEqual("WEBP"u8),
            ".svg" => IsSafeSvg(content),
            _ => false,
        };

    private static bool IsSafeSvg(ReadOnlySpan<byte> content)
    {
        string text;
        try
        {
            text = new UTF8Encoding(false, true).GetString(content);
        }
        catch (DecoderFallbackException)
        {
            return false;
        }

        return SvgRoot().IsMatch(text) && !SvgActiveContent().IsMatch(text);
    }

    [GeneratedRegex(@"^\s*(<\?xml[^>]*>\s*)?(<!--.*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex SvgRoot();

    // Script, event handlers, javascript: URLs, embedded HTML and external entities.
    [GeneratedRegex(@"<script|<foreignObject|<iframe|<embed|<object|\son\w+\s*=|javascript:|<!ENTITY", RegexOptions.IgnoreCase)]
    private static partial Regex SvgActiveContent();
}
