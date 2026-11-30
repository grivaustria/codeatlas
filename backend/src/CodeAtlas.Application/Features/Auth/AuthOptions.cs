using System.ComponentModel.DataAnnotations;

namespace CodeAtlas.Application.Features.Auth;

/// <summary>
/// JWT settings. <see cref="SigningKey"/> is a secret: set it with user-secrets in development
/// and an environment variable (<c>Jwt__SigningKey</c>) elsewhere, never in appsettings.
/// </summary>
public sealed class JwtOptions
{
    public const string Section = "Jwt";

    [Required]
    public string Issuer { get; set; } = "codeatlas-api";

    [Required]
    public string Audience { get; set; } = "codeatlas-web";

    [Required]
    [MinLength(32, ErrorMessage = "Jwt:SigningKey must be at least 32 characters.")]
    public string SigningKey { get; set; } = string.Empty;

    [Range(1, 120)]
    public int AccessTokenMinutes { get; set; } = 15;

    [Range(1, 90)]
    public int RefreshTokenDays { get; set; } = 7;
}

/// <summary>Creates the first (owner) account when none exists. The password comes from secrets only.</summary>
public sealed class OwnerOptions
{
    public const string Section = "Owner";

    public string? UserName { get; set; }

    public string? Email { get; set; }

    public string? Password { get; set; }
}

public sealed record TokenPair(string AccessToken, DateTime AccessTokenExpiresAt, string RefreshToken, DateTime RefreshTokenExpiresAt);

public sealed record LoginRequest(
    [Required, MaxLength(64)] string UserName,
    [Required, MinLength(OwnerBootstrapper.MinPasswordLength), MaxLength(128)] string Password);

public sealed record RefreshRequest([Required, MaxLength(128)] string RefreshToken);

public sealed record CurrentUser(Guid Uid, string UserName, string Email, DateTime? LastLoginAt);
