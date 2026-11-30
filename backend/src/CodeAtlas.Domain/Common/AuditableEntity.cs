namespace CodeAtlas.Domain.Common;

/// <summary>
/// Columns every table carries. Each entity also declares its own surrogate key <c>&lt;Entity&gt;Id</c>
/// (join tables too). The audit fields are set by the audit interceptor on save, never by callers.
/// </summary>
public abstract class AuditableEntity
{
    /// <summary>Public id exposed by the API; the int primary key stays internal.</summary>
    public Guid Uid { get; set; } = Guid.NewGuid();

    /// <summary>Soft delete / archive flag.</summary>
    public bool IsActive { get; set; } = true;

    public int? CreatedBy { get; set; }

    public DateTime CreatedAt { get; set; }

    public int? UpdatedBy { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public string? DeviceName { get; set; }

    public string? IPAddress { get; set; }
}
