using System.Text;
using CodeAtlas.Application.Common.Files;
using CodeAtlas.Application.Common.Responses;

namespace CodeAtlas.UnitTests;

public sealed class FileRulesTests
{
    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00];

    [Fact]
    public void A_real_png_is_accepted()
    {
        Assert.Equal(FileRules.KindImage, FileRules.Validate("logo.png", "image/png", Png).Kind);
    }

    [Fact]
    public void A_renamed_file_is_rejected_by_its_content()
    {
        var (_, problem) = FileRules.Check("logo.png", "image/png", "MZ not an image"u8);
        Assert.Equal(ErrorCodes.UnsupportedFileType, problem?.Type);
    }

    [Fact]
    public void The_declared_type_must_match_the_extension()
    {
        var (_, problem) = FileRules.Check("logo.png", "application/pdf", Png);
        Assert.Equal(415, problem?.StatusCode);
    }

    [Fact]
    public void An_svg_with_script_is_rejected()
    {
        var svg = Encoding.UTF8.GetBytes("<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>");
        Assert.NotNull(FileRules.Check("x.svg", "image/svg+xml", svg).Problem);
    }

    [Fact]
    public void An_empty_file_is_invalid()
    {
        Assert.Equal(ErrorCodes.ValidationError, FileRules.Check("x.pdf", "application/pdf", []).Problem?.Type);
    }
}
