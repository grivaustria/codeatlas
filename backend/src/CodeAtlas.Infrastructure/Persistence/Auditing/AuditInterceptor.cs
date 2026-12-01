using System.Text.Json;
using CodeAtlas.Application.Common.Context;
using CodeAtlas.Domain.Assets;
using CodeAtlas.Domain.Auditing;
using CodeAtlas.Domain.Common;
using CodeAtlas.Domain.Execution;
using CodeAtlas.Domain.Users;
using CodeAtlas.Domain.Workspaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Logging;

namespace CodeAtlas.Infrastructure.Persistence.Auditing;

/// <summary>
/// Fills the audit fields (<c>CreatedBy</c>, <c>CreatedAt</c>, <c>UpdatedBy</c>, <c>UpdatedAt</c>,
/// <c>DeviceName</c>, <c>IPAddress</c>) on every save and writes one <see cref="AuditLog"/> row per
/// changed entity to the logs schema after the save succeeds.
/// </summary>
public sealed partial class AuditInterceptor(
    IRequestContext request,
    IDbContextFactory<LogsDbContext> logsFactory,
    TimeProvider clock,
    ILogger<AuditInterceptor> logger) : SaveChangesInterceptor
{
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = false };

    // Never copied into the audit trail. Add secret or bulky columns here.
    private static readonly HashSet<string> RedactedProperties =
        [
            nameof(AppUser.PasswordHash), nameof(RefreshToken.TokenHash),

            // Bulky version content: the trail keeps SizeBytes and Sha256 instead.
            nameof(AssetFile.Content), nameof(AssetDocumentation.Markdown), nameof(AssetExample.SampleCode),
            nameof(AssetExample.InputJson), nameof(AssetExample.ExpectedOutputJson),

            // Editor UI state and settings (D-21, D-22): noise, not history. WorkspaceFile.Content shares the Content name.
            nameof(WorkspaceSession.OpenTabsJson), nameof(WorkspaceSession.LayoutJson), nameof(EditorWorkspace.SettingsJson),

            // Run input and output (D-47): untrusted and bulky; the trail keeps status, runtime and timings.
            nameof(ExecutionJob.FilesJson), nameof(ExecutionResult.Stdout), nameof(ExecutionResult.Stderr), nameof(ExecutionResult.TestsJson),
        ];

    // Rotated on every login/refresh: auditing them would only add noise.
    private static readonly HashSet<Type> UnloggedEntities = [typeof(RefreshToken)];

    private List<AuditLog> pending = [];

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        if (eventData.Context is not null)
        {
            Stamp(eventData.Context);
        }

        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        if (eventData.Context is not null)
        {
            Stamp(eventData.Context);
        }

        return base.SavingChanges(eventData, result);
    }

    public override async ValueTask<int> SavedChangesAsync(
        SaveChangesCompletedEventData eventData,
        int result,
        CancellationToken cancellationToken = default)
    {
        await FlushAsync(cancellationToken);
        return await base.SavedChangesAsync(eventData, result, cancellationToken);
    }

    public override int SavedChanges(SaveChangesCompletedEventData eventData, int result)
    {
        FlushAsync(CancellationToken.None).GetAwaiter().GetResult();
        return base.SavedChanges(eventData, result);
    }

    public override void SaveChangesFailed(DbContextErrorEventData eventData)
    {
        pending = [];
        base.SaveChangesFailed(eventData);
    }

    private void Stamp(DbContext context)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        pending = [];
        foreach (var entry in context.ChangeTracker.Entries<AuditableEntity>().ToList())
        {
            if (entry.State is EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.CreatedBy = request.UserId;
                entry.Entity.UpdatedAt = null;
                entry.Entity.UpdatedBy = null;
            }
            else if (entry.State is EntityState.Modified)
            {
                // Creation stamps are immutable.
                entry.Property(e => e.CreatedAt).IsModified = false;
                entry.Property(e => e.CreatedBy).IsModified = false;
                entry.Entity.UpdatedAt = now;
                entry.Entity.UpdatedBy = request.UserId;
            }
            else if (entry.State is not EntityState.Deleted)
            {
                continue;
            }

            if (entry.State is not EntityState.Deleted)
            {
                entry.Entity.DeviceName = Truncate(request.DeviceName, 256);
                entry.Entity.IPAddress = Truncate(request.IPAddress, 45);
            }

            if (!UnloggedEntities.Contains(entry.Entity.GetType()))
            {
                pending.Add(ToLog(entry, now));
            }
        }
    }

    private AuditLog ToLog(EntityEntry<AuditableEntity> entry, DateTime now)
    {
        var action = entry.State switch
        {
            EntityState.Added => AuditLog.ActionCreate,
            EntityState.Deleted => AuditLog.ActionDelete,
            _ when IsSoftDelete(entry) => AuditLog.ActionDelete,
            _ => AuditLog.ActionUpdate,
        };

        var properties = entry.Properties.Where(p => !p.Metadata.IsPrimaryKey()).ToList();
        string? Snapshot(Func<PropertyEntry, object?> value) => JsonSerializer.Serialize(
            properties.ToDictionary(p => p.Metadata.Name, p => Redact(p.Metadata.Name, value(p))),
            Json);

        var changed = entry.State is EntityState.Modified
            ? JsonSerializer.Serialize(
                properties.Where(p => p.IsModified && !Equals(p.OriginalValue, p.CurrentValue))
                    .ToDictionary(p => p.Metadata.Name, p => Redact(p.Metadata.Name, p.CurrentValue)),
                Json)
            : null;

        return new AuditLog
        {
            EntityName = entry.Metadata.ClrType.Name,
            EntityUid = entry.Entity.Uid,
            Action = action,
            OldData = entry.State is EntityState.Added ? null : Snapshot(p => p.OriginalValue),
            NewData = entry.State is EntityState.Deleted ? null : Snapshot(p => p.CurrentValue),
            ChangedData = changed,
            CreatedAt = now,
            CreatedBy = request.UserId,
            DeviceName = Truncate(request.DeviceName, 256),
            IPAddress = Truncate(request.IPAddress, 45),
        };
    }

    private async Task FlushAsync(CancellationToken cancellationToken)
    {
        if (pending.Count == 0)
        {
            return;
        }

        var logs = pending;
        pending = [];
        try
        {
            await using var logsContext = await logsFactory.CreateDbContextAsync(cancellationToken);
            logsContext.AuditLogs.AddRange(logs);
            await logsContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex)
        {
            // The data change already committed; a logging failure must not undo or fail it.
            LogAuditWriteFailed(logger, ex, logs.Count);
        }
    }

    private static bool IsSoftDelete(EntityEntry<AuditableEntity> entry)
    {
        var active = entry.Property(e => e.IsActive);
        return active.IsModified && active.OriginalValue && !active.CurrentValue;
    }

    private static object? Redact(string property, object? value) =>
        RedactedProperties.Contains(property) ? "***" : value;

    private static string? Truncate(string? value, int length) =>
        value is null || value.Length <= length ? value : value[..length];

    [LoggerMessage(Level = LogLevel.Error, Message = "Could not write {Count} audit log rows.")]
    private static partial void LogAuditWriteFailed(ILogger logger, Exception exception, int count);
}
