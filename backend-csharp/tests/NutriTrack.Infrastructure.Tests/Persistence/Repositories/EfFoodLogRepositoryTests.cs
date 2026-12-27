using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence.Repositories;

[Collection("Postgres")]
public class EfFoodLogRepositoryTests
{
    private readonly PostgresFixture _fixture;

    public EfFoodLogRepositoryTests(PostgresFixture fixture)
    {
        _fixture = fixture;
    }

    private NutriTrackDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql(_fixture.ConnectionString)
            .Options;

        return new NutriTrackDbContext(options);
    }

    [Fact]
    public async Task AddAsync_ThenListByUserAccountIdAsync_ReturnsTheLoggedFood()
    {
        await using var context = CreateContext();
        var repository = new EfFoodLogRepository(context);
        var userAccountId = Guid.NewGuid();
        var foodLog = FoodLog.Create(userAccountId, "Salmon and rice", 480, DateTimeOffset.UtcNow);

        await repository.AddAsync(foodLog, CancellationToken.None);
        var found = await repository.ListByUserAccountIdAsync(userAccountId, CancellationToken.None);

        var single = Assert.Single(found);
        Assert.Equal(foodLog.Id, single.Id);
        Assert.Equal("Salmon and rice", single.Description);
        Assert.Equal(480, single.Calories);
    }

    [Fact]
    public async Task ListByUserAccountIdAsync_OrdersByLoggedAtUtcDescending()
    {
        await using var context = CreateContext();
        var repository = new EfFoodLogRepository(context);
        var userAccountId = Guid.NewGuid();
        var earlier = FoodLog.Create(userAccountId, "Breakfast", 300, DateTimeOffset.UtcNow.AddHours(-2));
        var later = FoodLog.Create(userAccountId, "Lunch", 600, DateTimeOffset.UtcNow.AddHours(-1));
        await repository.AddAsync(earlier, CancellationToken.None);
        await repository.AddAsync(later, CancellationToken.None);

        var found = await repository.ListByUserAccountIdAsync(userAccountId, CancellationToken.None);

        Assert.Equal(2, found.Count);
        Assert.Equal("Lunch", found[0].Description);
        Assert.Equal("Breakfast", found[1].Description);
    }

    [Fact]
    public async Task ListByUserAccountIdAsync_WithNoFoodLogs_ReturnsEmptyList()
    {
        await using var context = CreateContext();
        var repository = new EfFoodLogRepository(context);

        var found = await repository.ListByUserAccountIdAsync(Guid.NewGuid(), CancellationToken.None);

        Assert.Empty(found);
    }
}
