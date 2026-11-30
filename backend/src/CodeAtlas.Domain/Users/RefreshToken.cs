using CodeAtlas.Domain.Common;

namespace CodeAtlas.Domain.Users;

/// <summary>Rotating refresh token. Only the SHA-256 hash of the token is stored.</summary>
public class RefreshToken : AuditableEntity
{
    public int RefreshTokenId { get; set; }

    public int AppUserId { get; set; }

    public AppUser? AppUser { get; set; }

    public string TokenHash { get; set; } = string.Empty;

    public DateTime ExpiresAt { get; set; }

    public DateTime? RevokedAt { get; set; }
}
