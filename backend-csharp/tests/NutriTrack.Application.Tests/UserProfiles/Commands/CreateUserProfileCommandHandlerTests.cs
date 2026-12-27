using Moq;
using NutriTrack.Application.UserProfiles.Commands;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Application.Tests.UserProfiles.Commands;

public class CreateUserProfileCommandHandlerTests
{
    private static UserGoals SampleGoals() => new(TargetWeightKg: 70, CurrentWeightKg: 80, Direction: GoalDirection.Cut);

    [Fact]
    public async Task Handle_WithNewEmail_CreatesAndReturnsProfileId()
    {
        var repository = new Mock<IUserProfileRepository>();
        repository
            .Setup(r => r.GetByEmailAsync("user@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserProfile?)null);

        var handler = new CreateUserProfileCommandHandler(repository.Object);
        var command = new CreateUserProfileCommand(
            Guid.NewGuid(),
            "user@example.com",
            SampleGoals(),
            DietProtocolType.MacroOnly,
            TrackingDimension.Calories);

        var result = await handler.Handle(command, CancellationToken.None);

        Assert.NotEqual(Guid.Empty, result);
        repository.Verify(
            r => r.AddAsync(It.Is<UserProfile>(p => p.Email == "user@example.com" && p.UserAccountId == command.UserAccountId), It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task Handle_WithExistingEmail_ThrowsInvalidOperationException()
    {
        var existingProfile = UserProfile.Create(
            Guid.NewGuid(), "user@example.com", SampleGoals(), DietProtocolType.MacroOnly, TrackingDimension.Calories);
        var repository = new Mock<IUserProfileRepository>();
        repository
            .Setup(r => r.GetByEmailAsync("user@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingProfile);

        var handler = new CreateUserProfileCommandHandler(repository.Object);
        var command = new CreateUserProfileCommand(
            Guid.NewGuid(),
            "user@example.com",
            SampleGoals(),
            DietProtocolType.MacroOnly,
            TrackingDimension.Calories);

        await Assert.ThrowsAsync<InvalidOperationException>(() => handler.Handle(command, CancellationToken.None));
    }
}
