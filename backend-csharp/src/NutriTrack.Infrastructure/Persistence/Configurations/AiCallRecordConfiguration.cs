using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NutriTrack.Infrastructure.Persistence;

namespace NutriTrack.Infrastructure.Persistence.Configurations;

public sealed class AiCallRecordConfiguration : IEntityTypeConfiguration<AiCallRecord>
{
    public void Configure(EntityTypeBuilder<AiCallRecord> builder)
    {
        builder.ToTable("AiCallRecords");
        builder.HasKey(r => r.Id);
        builder.Property(r => r.Provider).HasConversion<string>().IsRequired();
        builder.HasIndex(r => new { r.UserAccountId, r.OccurredAtUtc });
    }
}
