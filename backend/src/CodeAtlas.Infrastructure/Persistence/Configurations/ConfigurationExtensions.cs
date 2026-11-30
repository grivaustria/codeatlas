using CodeAtlas.Domain.Common;
using CodeAtlas.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

internal static class ConfigurationExtensions
{
    /// <summary>Filter for unique indexes so a soft-deleted row does not block reusing its code.</summary>
    public const string ActiveOnly = "\"IsActive\" = TRUE";

    public static PropertyBuilder<string> Code(this PropertyBuilder<string> property, int length = 64) =>
        property.HasMaxLength(length).IsUnicode(false).IsRequired();

    public static PropertyBuilder<string> Text(this PropertyBuilder<string> property, int length) =>
        property.HasMaxLength(length).IsRequired();

    /// <summary>Column types, the unique Uid index and the AppUser foreign keys shared by every table.</summary>
    public static void ConfigureAuditColumns(this ModelBuilder modelBuilder, bool linkToAppUser)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes()
                     .Where(t => typeof(AuditableEntity).IsAssignableFrom(t.ClrType)))
        {
            var entity = modelBuilder.Entity(entityType.ClrType);
            entity.HasIndex(nameof(AuditableEntity.Uid)).IsUnique();
            entity.Property(nameof(AuditableEntity.IsActive)).HasDefaultValue(true);
            entity.Property(nameof(AuditableEntity.DeviceName)).HasMaxLength(256);
            entity.Property(nameof(AuditableEntity.IPAddress)).HasMaxLength(45).IsUnicode(false);

            if (!linkToAppUser)
            {
                continue;
            }

            entity.HasOne(typeof(AppUser)).WithMany()
                .HasForeignKey(nameof(AuditableEntity.CreatedBy)).OnDelete(DeleteBehavior.NoAction);
            entity.HasOne(typeof(AppUser)).WithMany()
                .HasForeignKey(nameof(AuditableEntity.UpdatedBy)).OnDelete(DeleteBehavior.NoAction);
        }
    }
}
