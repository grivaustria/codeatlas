using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Responses;

namespace CodeAtlas.UnitTests;

public sealed class PagingTests
{
    private sealed record Row(int Id, string Name, DateTime CreatedAt);

    private static SortMap<Row> Map() => new SortMap<Row>("name", r => r.Id)
        .Add("name", r => r.Name)
        .Add("createdAt", r => r.CreatedAt);

    [Fact]
    public void Sort_falls_back_to_the_default()
    {
        Assert.Equal("name", Map().Parse(null).Normalized);
    }

    [Fact]
    public void Sort_accepts_several_fields_and_descending()
    {
        var spec = Map().Parse("-createdAt, name");
        Assert.Equal("-createdAt,name", spec.Normalized);
        Assert.True(spec.Keys[0].Descending);
        Assert.False(spec.Keys[1].Descending);
    }

    [Fact]
    public void Sort_rejects_a_field_that_is_not_whitelisted()
    {
        var problem = Assert.Throws<ApiException>(() => Map().Parse("passwordHash"));
        Assert.Equal(400, problem.StatusCode);
        Assert.Equal(ErrorCodes.InvalidSort, problem.Type);
    }

    [Fact]
    public void Sorting_appends_the_tie_breaker()
    {
        var rows = new[] { new Row(2, "b", DateTime.UnixEpoch), new Row(1, "b", DateTime.UnixEpoch), new Row(3, "a", DateTime.UnixEpoch) };
        var sorted = rows.AsQueryable().ApplySort(Map().Parse("name")).Select(r => r.Id).ToList();
        Assert.Equal([3, 1, 2], sorted);
    }

    [Theory]
    [InlineData(null, null, 1, PagedQuery.DefaultPageSize)]
    [InlineData(0, 0, 1, 1)]
    [InlineData(5, 1000, 5, PagedQuery.MaxPageSize)]
    public void Page_and_size_are_clamped(int? page, int? size, int expectedPage, int expectedSize)
    {
        var query = new PagedQuery { Page = page, PageSize = size };
        Assert.Equal(expectedPage, query.EffectivePage);
        Assert.Equal(expectedSize, query.EffectivePageSize);
    }

    [Fact]
    public void Total_pages_rounds_up()
    {
        Assert.Equal(3, new PagedResult<int>([], 1, 10, 21).TotalPages);
        Assert.Equal(0, new PagedResult<int>([], 1, 10, 0).TotalPages);
    }
}
