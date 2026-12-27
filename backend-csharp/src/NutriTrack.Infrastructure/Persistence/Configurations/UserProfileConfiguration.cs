using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using NutriTrack.Domain.Entities;

namespace NutriTrack.Infrastructure.Persistence.Configurations;

public sealed class UserProfileConfiguration : IEntityTypeConfiguration<UserProfile>
{
    public void Configure(EntityTypeBuilder<UserProfile> builder)
    {
        builder.ToTable("UserProfiles");
        builder.HasKey(p => p.Id);
        builder.Property(p => p.Email).IsRequired().HasMaxLength(320);
        builder.Property(p => p.UserAccountId).IsRequired();
        builder.HasIndex(p => p.UserAccountId).IsUnique();

        // ComplexProperty (not OwnsOne): UserGoals is bound through UserProfile's
        // only constructor, and EF Core's constructor-binding convention cannot
        // bind an owned-entity navigation — only a complex property supports
        // both constructor binding and a non-nullable value-object column group.
        builder.ComplexProperty(p => p.Goals, goals =>
        {
            goals.Property(g => g.TargetWeightKg).HasColumnName("TargetWeightKg");
            goals.Property(g => g.CurrentWeightKg).HasColumnName("CurrentWeightKg");
            goals.Property(g => g.Direction).HasColumnName("GoalDirection");
        });
    }
}
