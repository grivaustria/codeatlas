using System.Security.Cryptography;
using CodeAtlas.Application.Common.Persistence;
using CodeAtlas.Domain.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace CodeAtlas.Application.Features.Auth;

/// <summary>
/// Creates the owner account when no account exists yet: from <c>Owner</c> settings (secrets), or,
/// in Development only, as <c>owner</c> with a generated password printed once to the console.
/// </summary>
public sealed partial class OwnerBootstrapper(
    IAppDbContext db,
    IPasswordHasher<AppUser> hasher,
    IOptions<OwnerOptions> options,
    IHostEnvironment environment,
    ILogger<OwnerBootstrapper> logger)
{
    public const int MinPasswordLength = 12;
    public const string DevelopmentUserName = "owner";

    // No look-alike characters (0/O, 1/l/I), so the printed password is easy to type.
    private const string PasswordAlphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public async Task EnsureOwnerAsync(CancellationToken cancellationToken)
    {
        if (await db.AppUsers.AnyAsync(cancellationToken))
        {
            return;
        }

        var settings = options.Value;
        var configured = !string.IsNullOrWhiteSpace(settings.UserName) && !string.IsNullOrEmpty(settings.Password);
        if (!configured && !environment.IsDevelopment())
        {
            LogNoOwner(logger);
            return;
        }

        var userName = configured ? settings.UserName! : DevelopmentUserName;
        var password = configured ? settings.Password! : RandomNumberGenerator.GetString(PasswordAlphabet, 16);
        if (password.Length < MinPasswordLength)
        {
            throw new InvalidOperationException("Owner:Password must be at least " + MinPasswordLength + " characters.");
        }

        var user = new AppUser { UserName = userName, Email = settings.Email ?? string.Empty };
        user.PasswordHash = hasher.HashPassword(user, password);
        db.AppUsers.Add(user);
        await db.SaveChangesAsync(cancellationToken);
        LogCreated(logger, userName);

        if (!configured)
        {
            // Local only, shown once on the developer's own console and never logged.
            Console.WriteLine();
            Console.WriteLine("  ==========================================================");
            Console.WriteLine("  Local owner account created (shown once, save it now):");
            Console.WriteLine("    user name: " + userName);
            Console.WriteLine("    password:  " + password);
            Console.WriteLine("  Lost it? Reset the local database and start again.");
            Console.WriteLine("  ==========================================================");
            Console.WriteLine();
        }
    }

    [LoggerMessage(Level = LogLevel.Warning, Message = "No account exists and Owner is not configured; protected endpoints are unusable until one is created.")]
    private static partial void LogNoOwner(ILogger logger);

    [LoggerMessage(Level = LogLevel.Information, Message = "Created the owner account {UserName}.")]
    private static partial void LogCreated(ILogger logger, string userName);
}
