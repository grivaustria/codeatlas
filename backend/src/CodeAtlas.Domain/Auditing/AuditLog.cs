using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Auditing;

/// <summary>One change to a row. Lives in the separate <c>logs</c> schema.</summary>
public class AuditLog : AuditableEntity
{
    public const string ActionCreate = "Create";
    public const string ActionUpdate = "Update";
    public const string ActionDelete = "Delete";

    public long AuditLogId { get; set; }

    public string EntityName { get; set; } = string.Empty;

    public Guid EntityUid { get; set; }

    public string Action { get; set; } = string.Empty;

    /// <summary>JSON of the values before the change (Update, Delete).</summary>
    public string? OldData { get; set; }

    /// <summary>JSON of the values after the change (Create, Update).</summary>
    public string? NewData { get; set; }

    /// <summary>JSON of only the properties that changed (Update).</summary>
    public string? ChangedData { get; set; }
}
