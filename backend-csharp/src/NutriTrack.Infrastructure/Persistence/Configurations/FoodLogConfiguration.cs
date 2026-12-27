using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NutriTrack.Domain.Entities;

namespace NutriTrack.Infrastructure.Persistence.Configurations;

public sealed class FoodLogConfiguration : IEntityTypeConfiguration<FoodLog>
{
    public void Configure(EntityTypeBuilder<FoodLog> builder)
    {
        builder.ToTable("FoodLogs");
        builder.HasKey(f => f.Id);
        builder.Property(f => f.UserAccountId).IsRequired();
        builder.Property(f => f.Description).IsRequired().HasMaxLength(500);
        builder.Property(f => f.Calories).IsRequired();
        builder.Property(f => f.LoggedAtUtc).IsRequired();
        builder.HasIndex(f => new { f.UserAccountId, f.LoggedAtUtc });
    }
}
