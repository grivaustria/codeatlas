using CodeAtlas.Application.Common.Text;

namespace CodeAtlas.UnitTests;

/// <summary>
/// PostgreSQL jsonb hands JSON back with keys reordered and numbers normalised; the canonical form makes a
/// value read back from jsonb equal to the one that was saved, so "nothing changed" checks hold on Postgres.
/// </summary>
public sealed class CanonicalJsonTests
{
    [Theory]
    [InlineData("""{"min":0,"max":10,"step":1}""", """{"max": 10, "min": 0, "step": 1}""")]
    [InlineData("""{"b":{"y":1,"x":[2,{"d":1,"c":2}]},"a":true}""", """{"a": true, "b": {"x": [2, {"c": 2, "d": 1}], "y": 1}}""")]
    [InlineData("""[1e2, 1.50, -0.5]""", """[100, 1.50, -0.5]""")]
    [InlineData("""{"a":1,"a":2}""", """{"a": 2}""")]
    public void Jsonb_round_trips_have_the_same_canonical_form(string sent, string readBack) =>
        Assert.Equal(CanonicalJson.Normalize(sent), CanonicalJson.Normalize(readBack));

    [Fact]
    public void The_canonical_form_is_compact_with_sorted_keys()
    {
        Assert.Equal("""{"max":10,"min":0,"options":["b","a"]}""", CanonicalJson.Normalize("""{ "options": ["b", "a"], "min": 0, "max": 10 }"""));
        Assert.Null(CanonicalJson.Normalize("  "));
        Assert.Equal("\"caf\\u00E9\"", CanonicalJson.Normalize("\"café\""));
    }
}
