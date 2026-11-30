namespace CodeAtlas.Application.Common.Files;

/// <summary>File extension → editor (Monaco) language id; <c>plaintext</c> when unknown.</summary>
public static class LanguageMap
{
    public const string PlainText = "plaintext";

    private static readonly Dictionary<string, string> ByExtension = new(StringComparer.OrdinalIgnoreCase)
    {
        [".ts"] = "typescript",
        [".tsx"] = "typescript",
        [".mts"] = "typescript",
        [".cts"] = "typescript",
        [".js"] = "javascript",
        [".jsx"] = "javascript",
        [".mjs"] = "javascript",
        [".cjs"] = "javascript",
        [".json"] = "json",
        [".css"] = "css",
        [".scss"] = "scss",
        [".html"] = "html",
        [".md"] = "markdown",
        [".cs"] = "csharp",
        [".sql"] = "sql",
        [".py"] = "python",
        [".sh"] = "shell",
        [".ps1"] = "powershell",
        [".yml"] = "yaml",
        [".yaml"] = "yaml",
        [".xml"] = "xml",
        [".csproj"] = "xml",
    };

    public static string FromPath(string path)
    {
        var dot = path.LastIndexOf('.');
        var slash = path.LastIndexOf('/');
        if (dot <= slash + 1)
        {
            return PlainText;
        }

        return ByExtension.GetValueOrDefault(path[dot..], PlainText);
    }
}
