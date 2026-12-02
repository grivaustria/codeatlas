using System.Reflection;
using CodeAtlas.Domain.Common;
using CodeAtlas.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Infrastructure.Retention;

/// <summary>How long logs and audit network data are kept (D-55, legal programme Phase 4).</summary>
public sealed class RetentionOptions
{
    public const string Section = "Retention";

    /// <summary>Off only for diagnosis; the privacy notice promises the purge.</summary>
    public bool Enabled { get; set; } = true;

    /// <summary>Age in days after which data is purged. D-55: one month.</summary>
    public int Days { get; set; } = 30;

    public int IntervalHours { get; set; } = 24;

    /// <summary>Wait after start-up before the first run, so it never competes with a cold start.</summary>
    public int StartupDelayMinutes { get; set; } = 5;
}

/// <summary>What one purge removed or cleared (counts only: never the data itself).</summary>
public sealed record RetentionResult(int AuditRowsDeleted, int RowsAnonymised, int RefreshTokensDeleted);

/// <summary>
/// Enforces the one-month retention (D-55, R-07): clears <c>DeviceName</c> and <c>IPAddress</c> on every audited
/// table for rows last changed before the cutoff, deletes older <c>logs.AuditLog</c> rows, and deletes refresh
/// tokens that expired before the cutoff. Bulk statements only, so the purge itself writes no audit rows and
/// keeps <c>UpdatedAt</c> untouched.
/// </summary>
public sealed partial class RetentionService(
    AppDbContext app,
    IDbContextFactory<LogsDbContext> logsFactory,
    IOptions<RetentionOptions> options,
    ILogger<RetentionService> logger)
{
    private static readonly MethodInfo AnonymiseMethod =
        typeof(RetentionService).GetMethod(nameof(AnonymiseAsync), BindingFlags.NonPublic | BindingFlags.Static)!;

    public async Task<RetentionResult> PurgeAsync(DateTime nowUtc, CancellationToken cancellationToken)
    {
        var days = Math.Max(1, options.Value.Days);
        var cutoff = nowUtc.AddDays(-days);

        var anonymised = 0;
        var audited = app.Model.GetEntityTypes()
            .Where(t => t.BaseType is null && !t.IsOwned() && typeof(AuditableEntity).IsAssignableFrom(t.ClrType))
            .Select(t => t.ClrType)
            .Distinct();
        foreach (var type in audited)
        {
            anonymised += await (Task<int>)AnonymiseMethod.MakeGenericMethod(type).Invoke(null, [app, cutoff, cancellationToken])!;
        }

        var tokens = await app.RefreshTokens.Where(t => t.ExpiresAt < cutoff).ExecuteDeleteAsync(cancellationToken);

        await using var logs = await logsFactory.CreateDbContextAsync(cancellationToken);
        var audit = await logs.AuditLogs.Where(a => a.CreatedAt < cutoff).ExecuteDeleteAsync(cancellationToken);

        var result = new RetentionResult(audit, anonymised, tokens);
        LogPurged(logger, days, result.AuditRowsDeleted, result.RowsAnonymised, result.RefreshTokensDeleted);
        return result;
    }

    private static Task<int> AnonymiseAsync<T>(AppDbContext db, DateTime cutoff, CancellationToken cancellationToken)
        where T : AuditableEntity =>
        db.Set<T>()
            .Where(e => (e.UpdatedAt ?? e.CreatedAt) < cutoff && (e.DeviceName != null || e.IPAddress != null))
            .ExecuteUpdateAsync(set => set.SetProperty(e => e.DeviceName, (string?)null).SetProperty(e => e.IPAddress, (string?)null), cancellationToken);

    [LoggerMessage(Level = LogLevel.Information, Message = "Retention ({Days} days): deleted {Audit} audit rows, anonymised {Rows} rows, deleted {Tokens} refresh tokens.")]
    private static partial void LogPurged(ILogger logger, int days, int audit, int rows, int tokens);
}
