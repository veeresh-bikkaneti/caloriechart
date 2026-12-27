using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Infrastructure.Persistence;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence;

public class NutriTrackDbContextTests
{
    private static NutriTrackDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql("Host=localhost;Port=5432;Database=nutritrack_model_check;Username=postgres;Password=postgres")
            .Options;

        return new NutriTrackDbContext(options);
    }

    [Fact]
    public void Model_MapsUserAccountAndUserProfile()
    {
        using var context = CreateContext();

        var model = context.Model;

        Assert.NotNull(model.FindEntityType(typeof(UserAccount)));
        Assert.NotNull(model.FindEntityType(typeof(UserProfile)));
    }
}
