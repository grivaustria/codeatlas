namespace CodeAtlas.IntegrationTests;

/// <summary>
/// The licence fields a test sends with an asset (legal programme Phase 3): a Public asset must carry a licence
/// and a copyright notice, so helpers that may create Public assets send these.
/// </summary>
internal static class TestLicense
{
    public const string Code = "all-rights-reserved";

    public const string Holder = "Test owner";

    public static int Year => DateTime.UtcNow.Year;

    /// <summary>The licence for <paramref name="visibility"/>: none for Private (it stays optional there).</summary>
    public static string? CodeFor(string? visibility) => visibility == "Public" ? Code : null;
}
