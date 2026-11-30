using CodeAtlas.Application.Common.Text;

namespace CodeAtlas.UnitTests;

public sealed class SlugGeneratorTests
{
    [Theory]
    [InlineData("Data Table", "data-table")]
    [InlineData("  useDebounce (v2)! ", "usedebounce-v2")]
    [InlineData("Café Menü", "cafe-menu")]
    [InlineData("C# — EF Core config", "c-ef-core-config")]
    [InlineData("!!!", "item")]
    public void Slugify_makes_url_names(string input, string expected)
    {
        Assert.Equal(expected, SlugGenerator.Slugify(input));
    }

    [Fact]
    public void Slugify_caps_the_length_without_a_trailing_dash()
    {
        var slug = SlugGenerator.Slugify(new string('a', 79) + " b" + new string('c', 30));
        Assert.True(slug.Length <= SlugGenerator.MaxLength);
        Assert.False(slug.EndsWith('-'));
    }

    [Fact]
    public void MakeUnique_appends_the_first_free_number()
    {
        Assert.Equal("table", SlugGenerator.MakeUnique("table", []));
        Assert.Equal("table-3", SlugGenerator.MakeUnique("table", ["table", "table-2"]));
    }
}
