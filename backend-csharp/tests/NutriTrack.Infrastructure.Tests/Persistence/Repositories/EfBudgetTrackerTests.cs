using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence.Repositories;

[Collection("Postgres")]
public class EfBudgetTrackerTests
{
    private readonly PostgresFixture _fixture;

    public EfBudgetTrackerTests(PostgresFixture fixture)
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
    public async Task RecordCallAsync_ThenGetSpendSinceAsync_SumsRecordedCosts()
    {
        await using var context = CreateContext();
        var tracker = new EfBudgetTracker(context);
        var userId = Guid.NewGuid();
        var since = DateTimeOffset.UtcNow.AddMinutes(-1);

        await tracker.RecordCallAsync(userId, LlmProviderType.Anthropic, new CallCost(InputCost: 0.10m, OutputCost: 0.20m), CancellationToken.None);
        await tracker.RecordCallAsync(userId, LlmProviderType.OpenAi, new CallCost(InputCost: 0.05m, OutputCost: 0.05m), CancellationToken.None);

        var spend = await tracker.GetSpendSinceAsync(userId, since, CancellationToken.None);

        Assert.Equal(0.40m, spend);
    }

    [Fact]
    public async Task CountCallsSinceAsync_CountsOnlyCallsForThatUserSinceGivenTime()
    {
        await using var context = CreateContext();
        var tracker = new EfBudgetTracker(context);
        var userId = Guid.NewGuid();
        var otherUserId = Guid.NewGuid();
        var since = DateTimeOffset.UtcNow.AddMinutes(-1);

        await tracker.RecordCallAsync(userId, LlmProviderType.Gemini, new CallCost(0.01m, 0.01m), CancellationToken.None);
        await tracker.RecordCallAsync(userId, LlmProviderType.Gemini, new CallCost(0.01m, 0.01m), CancellationToken.None);
        await tracker.RecordCallAsync(otherUserId, LlmProviderType.Gemini, new CallCost(0.01m, 0.01m), CancellationToken.None);

        var count = await tracker.CountCallsSinceAsync(userId, since, CancellationToken.None);

        Assert.Equal(2, count);
    }

    [Fact]
    public async Task GetSpendSinceAsync_WithNoCalls_ReturnsZero()
    {
        await using var context = CreateContext();
        var tracker = new EfBudgetTracker(context);

        var spend = await tracker.GetSpendSinceAsync(Guid.NewGuid(), DateTimeOffset.UtcNow.AddDays(-1), CancellationToken.None);

        Assert.Equal(0m, spend);
    }
}
