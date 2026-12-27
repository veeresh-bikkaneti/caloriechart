using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace NutriTrack.Infrastructure.Persistence;

public sealed class NutriTrackDbContextFactory : IDesignTimeDbContextFactory<NutriTrackDbContext>
{
    public NutriTrackDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("NUTRITRACK_DESIGN_TIME_CONNECTION_STRING")
            ?? "Host=localhost;Port=5432;Database=nutritrack_design;Username=postgres;Password=postgres";

        var optionsBuilder = new DbContextOptionsBuilder<NutriTrackDbContext>();
        optionsBuilder.UseNpgsql(connectionString);

        return new NutriTrackDbContext(optionsBuilder.Options);
    }
}
