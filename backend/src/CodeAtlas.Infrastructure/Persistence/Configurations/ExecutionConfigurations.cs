using CodeAtlas.Domain.Execution;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace CodeAtlas.Infrastructure.Persistence.Configurations;

// Execution queue (D-47). TestsJson becomes jsonb on PostgreSQL only (AppDbContext.OnModelCreating).

internal sealed class ExecutionJobConfiguration : IEntityTypeConfiguration<ExecutionJob>
{
    public void Configure(EntityTypeBuilder<ExecutionJob> builder)
    {
        builder.HasKey(e => e.ExecutionJobId);
        builder.Property(e => e.Runtime).Code(32);
        builder.Property(e => e.Status).Code(16);
        builder.Property(e => e.FilesJson).IsRequired();
        builder.Property(e => e.EntryPath).HasMaxLength(260);
        builder.Property(e => e.CpuLimit).HasPrecision(4, 2);
        builder.Property(e => e.WorkerName).HasMaxLength(120);

        // The worker takes the oldest queued job; the per-user limit counts active jobs by creator.
        builder.HasIndex(e => new { e.Status, e.QueuedAt });
        builder.HasIndex(e => new { e.CreatedBy, e.Status });
        builder.HasOne(e => e.EditorWorkspace).WithMany().HasForeignKey(e => e.EditorWorkspaceId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(e => e.AssetVersion).WithMany().HasForeignKey(e => e.AssetVersionId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ExecutionResultConfiguration : IEntityTypeConfiguration<ExecutionResult>
{
    public void Configure(EntityTypeBuilder<ExecutionResult> builder)
    {
        builder.HasKey(e => e.ExecutionResultId);
        builder.Property(e => e.Stdout).IsRequired();
        builder.Property(e => e.Stderr).IsRequired();
        builder.HasIndex(e => e.ExecutionJobId).IsUnique();
        builder.HasOne(e => e.ExecutionJob).WithOne(j => j.Result).HasForeignKey<ExecutionResult>(e => e.ExecutionJobId).OnDelete(DeleteBehavior.Cascade);
    }
}
