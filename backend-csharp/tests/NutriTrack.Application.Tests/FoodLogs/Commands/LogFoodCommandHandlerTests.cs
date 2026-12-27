using Moq;
using NutriTrack.Application.FoodLogs.Commands;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using Xunit;

namespace NutriTrack.Application.Tests.FoodLogs.Commands;

public class LogFoodCommandHandlerTests
{
    [Fact]
    public async Task Handle_WithValidInput_AddsFoodLogAndReturnsItsId()
    {
        var userAccountId = Guid.NewGuid();
        var repository = new Mock<IFoodLogRepository>();
        FoodLog? captured = null;
        repository
            .Setup(r => r.AddAsync(It.IsAny<FoodLog>(), It.IsAny<CancellationToken>()))
            .Callback<FoodLog, CancellationToken>((foodLog, _) => captured = foodLog)
            .Returns(Task.CompletedTask);

        var handler = new LogFoodCommandHandler(repository.Object);

        var id = await handler.Handle(new LogFoodCommand(userAccountId, "Oatmeal with berries", 320), CancellationToken.None);

        Assert.NotNull(captured);
        Assert.Equal(id, captured!.Id);
        Assert.Equal(userAccountId, captured.UserAccountId);
        Assert.Equal("Oatmeal with berries", captured.Description);
        Assert.Equal(320, captured.Calories);
        repository.Verify(r => r.AddAsync(It.IsAny<FoodLog>(), It.IsAny<CancellationToken>()), Times.Once);
    }
}
