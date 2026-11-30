using CodeAtlas.Domain.Auditing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

/// <summary>Applied by <see cref="LogsDbContext"/> only; <see cref="AppDbContext"/> skips it.</summary>
internal sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.HasKey(e => e.AuditLogId);
        builder.Property(e => e.EntityName).Code(128);
        builder.Property(e => e.Action).Code(16);
        builder.HasIndex(e => new { e.EntityName, e.EntityUid });
        builder.HasIndex(e => e.CreatedAt);
    }
}
