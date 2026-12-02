using System.Globalization;
using CodeAtlas.Application.Features.Assets;

namespace CodeAtlas.UnitTests;

/// <summary>Copyright notice rules of the publish gate (legal programme Phase 3).</summary>
public sealed class CopyrightNoticeRulesTests
{
    [Theory]
    [InlineData("2026-12-31T09:59:00Z", 2026)] // 23:59 at UTC+14
    [InlineData("2026-12-31T10:00:00Z", 2027)] // new year at UTC+14
    [InlineData("2026-12-31T16:00:00Z", 2027)] // 00:00 in the Philippines (UTC+8)
    [InlineData("2027-06-01T00:00:00Z", 2027)]
    public void The_latest_year_is_the_year_somewhere_on_earth_has_reached(string utcNow, int expected) =>
        Assert.Equal(expected, AssetService.LatestCopyrightYear(DateTimeOffset.Parse(utcNow, CultureInfo.InvariantCulture)));

    [Theory]
    [InlineData('\n', true)]
    [InlineData('\t', true)]
    [InlineData((char)0x202E, true)]
    [InlineData((char)0x200B, true)]
    [InlineData((char)0x2029, true)]
    [InlineData('a', false)]
    [InlineData((char)0x00E9, false)]
    [InlineData(' ', false)]
    [InlineData((char)0x00F1, false)]
    public void Hidden_characters_are_line_breaks_controls_and_format_marks(char c, bool hidden) =>
        Assert.Equal(hidden, AssetService.IsHiddenCharacter(c));
}
