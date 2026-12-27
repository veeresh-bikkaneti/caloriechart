using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;

namespace NutriTrack.Infrastructure.Persistence;

public sealed class NutriTrackDbContext : DbContext
{
    public NutriTrackDbContext(DbContextOptions<NutriTrackDbContext> options) : base(options)
    {
    }

    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();
    public DbSet<FoodLog> FoodLogs => Set<FoodLog>();
    public DbSet<AiCallRecord> AiCallRecords => Set<AiCallRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(NutriTrackDbContext).Assembly);
    }
}
