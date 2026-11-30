using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Users;

/// <summary>An account that can sign in. The first one is created by the owner bootstrap.</summary>
public class AppUser : AuditableEntity
{
    public int AppUserId { get; set; }

    public string UserName { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public DateTime? LastLoginAt { get; set; }
}
