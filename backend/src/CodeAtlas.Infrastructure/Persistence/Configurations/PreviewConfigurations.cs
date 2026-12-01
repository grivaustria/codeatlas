using CodeAtlas.Domain.Preview;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

internal sealed class PreviewDependencyConfiguration : IEntityTypeConfiguration<PreviewDependency>
{
    public void Configure(EntityTypeBuilder<PreviewDependency> builder)
    {
        builder.HasKey(e => e.PreviewDependencyId);
        builder.Property(e => e.Template).Code(16);
        builder.Property(e => e.PackageName).Code(214);
        builder.Property(e => e.VersionRange).Code(64);
        builder.HasIndex(e => new { e.Template, e.PackageName }).IsUnique().HasFilter(ConfigurationExtensions.ActiveOnly);
    }
}
