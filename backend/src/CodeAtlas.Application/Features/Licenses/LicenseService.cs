using System.Linq.Expressions;
using CodeAtlas.Application.Common.Paging;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Domain.Classification;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Application.Features.Licenses;

public sealed record LicenseDto(
    Guid Uid,
    string Code,
    string? SpdxId,
    string Name,
    string Summary,
    string Requirements,
    string? FullTextUrl,
    int SortOrder,
    bool IsActive);

/// <summary>
/// Licences an asset can carry (legal programme Phase 3). Read-only reference data, readable anonymously: the
/// rows come from <see cref="LicenseSeeder"/>, so a new licence type is a new seeded row, not a schema change.
/// </summary>
public sealed class LicenseService(IAppDbContext db)
{
    internal static readonly Expression<Func<License, LicenseDto>> ToDto =
        l => new LicenseDto(l.Uid, l.Code, l.SpdxId, l.Name, l.Summary, l.Requirements, l.FullTextUrl, l.SortOrder, l.IsActive);

    private static readonly SortMap<License> Sorts = new SortMap<License>("sortOrder,name", l => l.LicenseId)
        .Add("sortOrder", l => l.SortOrder)
        .Add("name", l => l.Name);

    public async Task<ListResult<LicenseDto>> ListAsync(PagedQuery query, CancellationToken cancellationToken)
    {
        var sort = Sorts.Parse(query.Sort);
        var page = await db.Licenses.AsNoTracking().Where(l => l.IsActive).ApplySort(sort).Select(ToDto)
            .ToPagedAsync(query.EffectivePage, query.EffectivePageSize, cancellationToken);
        return new ListResult<LicenseDto>(page, sort.Normalized, Filters.Of(("isActive", true)));
    }
}

/// <summary>
/// Seeds the built-in licences by code; existing rows are left alone. Summaries are plain-language guides only;
/// the steward's full text (<see cref="License.FullTextUrl"/>) governs. [CONFIRM: legal] wording.
/// </summary>
public sealed class LicenseSeeder(IAppDbContext db) : IDataSeeder
{
    public int Order => 25;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        License[] defaults =
        [
            new()
            {
                Code = License.AllRightsReserved,
                SpdxId = null,
                Name = "All rights reserved",
                Summary = "No licence is granted. The code may be viewed on CodeAtlas, but not copied, modified or redistributed without the copyright holder's written permission.",
                Requirements = "Ask the copyright holder for written permission before any reuse.",
                FullTextUrl = null,
                SortOrder = 10,
            },
            new()
            {
                Code = "mit",
                SpdxId = "MIT",
                Name = "MIT License",
                Summary = "Anyone may use, copy, modify, merge, publish, distribute, sublicense and sell copies, as long as the copyright notice and licence text are kept. Provided without warranty.",
                Requirements = "Include the copyright notice and the MIT License text in all copies or substantial portions.",
                FullTextUrl = "https://opensource.org/license/mit",
                SortOrder = 20,
            },
            new()
            {
                Code = "apache-2.0",
                SpdxId = "Apache-2.0",
                Name = "Apache License 2.0",
                Summary = "Like MIT, plus an express patent licence from contributors. Modified files must say they were changed. Provided without warranty.",
                Requirements = "Include the licence text and any NOTICE file, keep the copyright, patent, trademark and attribution notices, and mark files you changed.",
                FullTextUrl = "https://www.apache.org/licenses/LICENSE-2.0",
                SortOrder = 30,
            },
            new()
            {
                Code = "gpl-3.0-or-later",
                SpdxId = "GPL-3.0-or-later",
                Name = "GNU General Public License v3.0 or later",
                Summary = "Anyone may use, study, modify and share the code, but software that includes it and is distributed must also be released under the GPL, with its source code.",
                Requirements = "Keep the copyright and licence notices, provide the licence text, and make the complete corresponding source available under the GPL when you distribute it.",
                FullTextUrl = "https://www.gnu.org/licenses/gpl-3.0.html",
                SortOrder = 40,
            },
        ];
        var existing = await db.Licenses.Select(l => l.Code).ToListAsync(cancellationToken);
        db.Licenses.AddRange(defaults.Where(d => !existing.Contains(d.Code)));
        await db.SaveChangesAsync(cancellationToken);
    }
}
