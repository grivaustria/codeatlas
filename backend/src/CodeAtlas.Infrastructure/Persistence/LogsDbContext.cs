using CodeAtlas.Domain.Auditing;
using CodeAtlas.Infrastructure.Persistence.Configurations;
using Microsoft.EntityFrameworkCore;

namespace CodeAtlas.Infrastructure.Persistence;

/// <summary>Audit trail in its own <c>logs</c> schema, so data restores never touch history.</summary>
public class LogsDbContext(DbContextOptions<LogsDbContext> options) : DbContext(options)
{
    public const string Schema = "logs";

    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(Schema);
        new AuditLogConfiguration().Configure(modelBuilder.Entity<AuditLog>());
        modelBuilder.Entity<AuditLog>().ToTable(nameof(AuditLog));

        // AppUser lives in the other context, so CreatedBy/UpdatedBy carry no FK here.
        modelBuilder.ConfigureAuditColumns(linkToAppUser: false);
    }
}
