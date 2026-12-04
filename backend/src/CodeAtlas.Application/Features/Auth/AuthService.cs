using System.Globalization;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Application.Common.Responses;
using CodeAtlas.Domain.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace CodeAtlas.Application.Features.Auth;

/// <summary>
/// Login, refresh, logout and "who am I". Refresh tokens rotate on every use; presenting an
/// already-rotated token revokes every token of that account (a stolen token was replayed).
/// </summary>
public sealed class AuthService(
    IAppDbContext db,
    IPasswordHasher<AppUser> hasher,
    IOptions<JwtOptions> jwtOptions,
    TimeProvider clock)
{
    private static readonly ApiException InvalidLogin =
        new(401, ErrorCodes.Unauthorized, "The user name or password is incorrect.");

    private static readonly ApiException InvalidRefresh =
        new(401, ErrorCodes.Unauthorized, "The refresh token is invalid or expired.");

    private readonly JwtOptions jwt = jwtOptions.Value;

    public static SymmetricSecurityKey KeyFrom(JwtOptions options) => new(Encoding.UTF8.GetBytes(options.SigningKey));

    public async Task<TokenPair> LoginAsync(string userName, string password, CancellationToken cancellationToken)
    {
        var user = await db.AppUsers.SingleOrDefaultAsync(u => u.UserName == userName && u.IsActive, cancellationToken);
        if (user is null)
        {
            // Same work as a real check, so response time does not reveal which user names exist.
            hasher.HashPassword(new AppUser(), password);
            throw InvalidLogin;
        }

        var result = hasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (result == PasswordVerificationResult.Failed)
        {
            throw InvalidLogin;
        }

        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = hasher.HashPassword(user, password);
        }

        user.LastLoginAt = Now;
        return await IssueAsync(user, cancellationToken);
    }

    public async Task<TokenPair> RefreshAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var hash = Hash(refreshToken);
        var token = await db.RefreshTokens.Include(t => t.AppUser)
            .SingleOrDefaultAsync(t => t.TokenHash == hash, cancellationToken)
            ?? throw InvalidRefresh;

        if (token.RevokedAt is not null)
        {
            await RevokeAllAsync(token.AppUserId, cancellationToken);
            throw InvalidRefresh;
        }

        if (token.ExpiresAt <= Now || token.AppUser is not { IsActive: true })
        {
            throw InvalidRefresh;
        }

        // Claim the token with a conditional update: of several requests racing with one token, only one rotates it;
        // the losers are treated as a replay.
        var now = Now;
        var claimed = await db.RefreshTokens
            .Where(t => t.RefreshTokenId == token.RefreshTokenId && t.RevokedAt == null)
            .ExecuteUpdateAsync(set => set
                .SetProperty(t => t.RevokedAt, now)
                .SetProperty(t => t.UpdatedAt, now)
                .SetProperty(t => t.UpdatedBy, token.AppUserId), cancellationToken);
        if (claimed == 0)
        {
            await RevokeAllAsync(token.AppUserId, cancellationToken);
            throw InvalidRefresh;
        }

        return await IssueAsync(token.AppUser, cancellationToken);
    }

    public async Task LogoutAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var hash = Hash(refreshToken);
        var token = await db.RefreshTokens.SingleOrDefaultAsync(t => t.TokenHash == hash, cancellationToken);
        if (token is { RevokedAt: null })
        {
            token.RevokedAt = Now;
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    public async Task<CurrentUser> GetCurrentAsync(int? userId, CancellationToken cancellationToken)
    {
        var user = await db.AppUsers.AsNoTracking()
            .SingleOrDefaultAsync(u => u.AppUserId == userId && u.IsActive, cancellationToken)
            ?? throw new ApiException(401, ErrorCodes.Unauthorized, "Sign in to use this endpoint.");
        return new CurrentUser(user.Uid, user.UserName, user.Email, user.LastLoginAt);
    }

    private DateTime Now => clock.GetUtcNow().UtcDateTime;

    private async Task<TokenPair> IssueAsync(AppUser user, CancellationToken cancellationToken)
    {
        var accessExpires = Now.AddMinutes(jwt.AccessTokenMinutes);
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = jwt.Issuer,
            Audience = jwt.Audience,
            IssuedAt = Now,
            NotBefore = Now,
            Expires = accessExpires,
            Subject = new ClaimsIdentity(
            [
                new Claim(JwtRegisteredClaimNames.Sub, user.AppUserId.ToString(CultureInfo.InvariantCulture)),
                new Claim(JwtRegisteredClaimNames.UniqueName, user.UserName),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            ]),
            SigningCredentials = new SigningCredentials(KeyFrom(jwt), SecurityAlgorithms.HmacSha256),
        };
        var accessToken = new JsonWebTokenHandler().CreateToken(descriptor);

        var refreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
        var refreshExpires = Now.AddDays(jwt.RefreshTokenDays);
        db.RefreshTokens.Add(new RefreshToken
        {
            AppUserId = user.AppUserId,
            TokenHash = Hash(refreshToken),
            ExpiresAt = refreshExpires,
        });
        await db.SaveChangesAsync(cancellationToken);

        return new TokenPair(accessToken, accessExpires, refreshToken, refreshExpires);
    }

    private async Task RevokeAllAsync(int appUserId, CancellationToken cancellationToken)
    {
        var active = await db.RefreshTokens
            .Where(t => t.AppUserId == appUserId && t.RevokedAt == null)
            .ToListAsync(cancellationToken);
        active.ForEach(t => t.RevokedAt = Now);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static string Hash(string token) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
