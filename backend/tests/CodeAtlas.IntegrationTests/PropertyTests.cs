using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace CodeAtlas.IntegrationTests;

/// <summary>Phase 5 property schemas (D-31, D-32): part of the version snapshot, validated per kind.</summary>
public sealed class PropertyTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task<JsonElement> DataAsync(HttpResponseMessage response) =>
        (await response.ReadEnvelopeAsync()).GetProperty("data");

    private static async Task<string> CreateAssetAsync(HttpClient owner)
    {
        var name = "Configurable " + Guid.NewGuid().ToString("N")[..8];
        var response = await owner.PostAsJsonAsync("/api/assets", new { name, summary = "s", typeCode = "component", technologyCode = "react", visibility = "Private" }, Ct);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await DataAsync(response)).GetProperty("uid").GetString()!;
    }

    private static readonly object[] AllKinds =
    [
        new { name = "title", label = "Title", kind = "string", schema = new { maxLength = 40 }, defaultValue = "Hello", isRequired = true },
        new { name = "count", kind = "number", schema = new { min = 0, max = 10, step = 1 }, defaultValue = 3 },
        new { name = "open", kind = "boolean", defaultValue = false },
        new { name = "size", kind = "select", schema = new { options = new[] { "sm", "md", "lg" } }, defaultValue = "md" },
        new { name = "tags", kind = "multiselect", schema = new { options = new[] { "a", "b" } }, defaultValue = new[] { "b" } },
        new { name = "accent", kind = "color", defaultValue = "#3366ff" },
        new { name = "style", kind = "object", defaultValue = new { padding = 4 } },
        new { name = "items", kind = "array", schema = new { itemKind = "number" }, defaultValue = new[] { 1, 2 } },
    ];

    private static object Body(string baseVersion, object[] properties, string content = "export default function P() { return null; }") => new
    {
        bump = "patch",
        baseVersion,
        changeDescription = "Properties",
        files = new[] { new { path = "preview.tsx", content } },
        properties,
    };

    private static Task<HttpResponseMessage> SaveAsync(HttpClient owner, string uid, object body) =>
        owner.PostAsJsonAsync("/api/assets/" + uid + "/versions", body, Ct);

    [Fact]
    public async Task Properties_of_every_kind_are_saved_with_the_version_in_order()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await CreateAssetAsync(owner);

        var saved = await SaveAsync(owner, uid, Body("1.0.0", AllKinds));
        Assert.Equal(HttpStatusCode.Created, saved.StatusCode);

        var current = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/current", Ct));
        var properties = current.GetProperty("properties").EnumerateArray().ToList();
        Assert.Equal(["title", "count", "open", "size", "tags", "accent", "style", "items"], properties.Select(p => p.GetProperty("name").GetString()));
        Assert.Equal("Title", properties[0].GetProperty("label").GetString());
        Assert.Equal("count", properties[1].GetProperty("label").GetString());
        Assert.True(properties[0].GetProperty("isRequired").GetBoolean());
        Assert.Equal(40, properties[0].GetProperty("schema").GetProperty("maxLength").GetInt32());
        Assert.Equal(4, properties[6].GetProperty("defaultValue").GetProperty("padding").GetInt32());
        Assert.Equal(JsonValueKind.Null, properties[2].GetProperty("schema").ValueKind);

        var registered = await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/1.0.0", Ct));
        Assert.Empty(registered.GetProperty("properties").EnumerateArray());
    }

    [Fact]
    public async Task A_schema_change_alone_is_a_new_version_and_an_identical_one_is_rejected()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await CreateAssetAsync(owner);
        await SaveAsync(owner, uid, Body("1.0.0", AllKinds));

        var same = await SaveAsync(owner, uid, Body("1.0.1", AllKinds));
        Assert.Equal(HttpStatusCode.BadRequest, same.StatusCode);

        var changed = await SaveAsync(owner, uid, Body("1.0.1", [.. AllKinds.Take(2)]));
        Assert.Equal(HttpStatusCode.Created, changed.StatusCode);
        Assert.Equal(2, (await DataAsync(changed)).GetProperty("properties").GetArrayLength());
        Assert.Equal(8, (await DataAsync(await owner.GetAsync($"/api/assets/{uid}/versions/1.0.1", Ct))).GetProperty("properties").GetArrayLength());
    }

    public static TheoryData<string, string> InvalidProperties => new()
    {
        { "Name", """{"name":"my-prop","kind":"string"}""" },
        { "Name", """{"name":"key","kind":"string"}""" },
        { "Kind", """{"name":"x","kind":"date"}""" },
        { "Schema", """{"name":"x","kind":"select"}""" },
        { "Schema", """{"name":"x","kind":"select","schema":{"options":["a","a"]}}""" },
        { "Schema", """{"name":"x","kind":"number","schema":{"min":5,"max":1}}""" },
        { "Schema", """{"name":"x","kind":"boolean","schema":{"options":["a"]}}""" },
        { "Schema", """{"name":"x","kind":"array","schema":{"itemKind":"date"}}""" },
        { "DefaultValue", """{"name":"x","kind":"number","schema":{"max":2},"defaultValue":5}""" },
        { "DefaultValue", """{"name":"x","kind":"select","schema":{"options":["a"]},"defaultValue":"b"}""" },
        { "DefaultValue", """{"name":"x","kind":"color","defaultValue":"red"}""" },
        { "DefaultValue", """{"name":"x","kind":"array","schema":{"itemKind":"string"},"defaultValue":[1]}""" },
        { "DefaultValue", """{"name":"x","kind":"object","defaultValue":[1]}""" },
    };

    [Theory]
    [MemberData(nameof(InvalidProperties))]
    public async Task Invalid_properties_are_rejected_with_the_field(string field, string json)
    {
        using var property = JsonDocument.Parse(json);
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await CreateAssetAsync(owner);

        var response = await SaveAsync(owner, uid, Body("1.0.0", [property.RootElement]));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Properties[0]." + field, (await response.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_repeated_name_is_rejected()
    {
        var owner = await factory.CreateOwnerClientAsync();
        var uid = await CreateAssetAsync(owner);

        var response = await SaveAsync(owner, uid, Body("1.0.0", [new { name = "a", kind = "string" }, new { name = "a", kind = "number" }]));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("used twice", (await response.ReadEnvelopeAsync()).GetProperty("error").GetProperty("message").GetString(), StringComparison.Ordinal);
    }
}
