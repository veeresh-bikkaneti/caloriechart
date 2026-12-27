using Moq;
using NutriTrack.Application.FoodLogs.Queries;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using Xunit;

namespace NutriTrack.Application.Tests.FoodLogs.Queries;

public class ListFoodLogsQueryHandlerTests
{
    [Fact]
    public async Task Handle_ReturnsSummariesForTheRequestedUserAccount()
    {
        var userAccountId = Guid.NewGuid();
        var loggedAt = new DateTimeOffset(2026, 7, 5, 8, 0, 0, TimeSpan.Zero);
        var foodLog = FoodLog.Create(userAccountId, "Greek yogurt", 150, loggedAt);
        var repository = new Mock<IFoodLogRepository>();
        repository
            .Setup(r => r.ListByUserAccountIdAsync(userAccountId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new[] { foodLog });

        var handler = new ListFoodLogsQueryHandler(repository.Object);

        var result = await handler.Handle(new ListFoodLogsQuery(userAccountId), CancellationToken.None);

        var summary = Assert.Single(result);
        Assert.Equal(foodLog.Id, summary.Id);
        Assert.Equal("Greek yogurt", summary.Description);
        Assert.Equal(150, summary.Calories);
        Assert.Equal(loggedAt, summary.LoggedAtUtc);
    }

    [Fact]
    public async Task Handle_WithNoFoodLogs_ReturnsEmptyList()
    {
        var userAccountId = Guid.NewGuid();
        var repository = new Mock<IFoodLogRepository>();
        repository
            .Setup(r => r.ListByUserAccountIdAsync(userAccountId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(Array.Empty<FoodLog>());

        var handler = new ListFoodLogsQueryHandler(repository.Object);

        var result = await handler.Handle(new ListFoodLogsQuery(userAccountId), CancellationToken.None);

        Assert.Empty(result);
    }
}
