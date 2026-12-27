using Moq;
using NutriTrack.Application.Identity.Commands;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Persistence;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.Security;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Application.Tests.Identity.Commands;

public class RegisterUserCommandHandlerTests
{
    private static UserGoals SampleGoals() => new(TargetWeightKg: 70, CurrentWeightKg: 80, Direction: GoalDirection.Cut);

    private static RegisterUserCommand SampleCommand() => new(
        "new-user@example.com",
        "plaintext-password",
        SampleGoals(),
        DietProtocolType.MacroOnly,
        TrackingDimension.Calories);

    private static Mock<IUnitOfWork> PassThroughUnitOfWork()
    {
        var unitOfWork = new Mock<IUnitOfWork>();
        unitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<string>>>(), It.IsAny<CancellationToken>()))
            .Returns<Func<CancellationToken, Task<string>>, CancellationToken>((operation, ct) => operation(ct));
        return unitOfWork;
    }

    [Fact]
    public async Task Handle_WithNewEmail_CreatesAccountAndProfileAndReturnsToken()
    {
        var accountRepository = new Mock<IUserAccountRepository>();
        accountRepository
            .Setup(r => r.GetByEmailAsync("new-user@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserAccount?)null);
        var profileRepository = new Mock<IUserProfileRepository>();
        var passwordHasher = new Mock<IPasswordHasher>();
        passwordHasher.Setup(h => h.Hash("plaintext-password")).Returns("hashed-password");
        var tokenService = new Mock<IJwtTokenService>();
        tokenService.Setup(t => t.IssueToken(It.IsAny<Guid>())).Returns("fake-jwt-token");
        var unitOfWork = PassThroughUnitOfWork();

        var handler = new RegisterUserCommandHandler(
            accountRepository.Object, profileRepository.Object, passwordHasher.Object, tokenService.Object, unitOfWork.Object);

        var result = await handler.Handle(SampleCommand(), CancellationToken.None);

        Assert.Equal("fake-jwt-token", result);
        accountRepository.Verify(r => r.AddAsync(It.Is<UserAccount>(a => a.Email == "new-user@example.com" && a.PasswordHash == "hashed-password"), It.IsAny<CancellationToken>()), Times.Once);
        profileRepository.Verify(r => r.AddAsync(It.Is<UserProfile>(p => p.Email == "new-user@example.com"), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_WithExistingEmail_ThrowsInvalidOperationException()
    {
        var accountRepository = new Mock<IUserAccountRepository>();
        accountRepository
            .Setup(r => r.GetByEmailAsync("new-user@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync(UserAccount.Create("new-user@example.com", "some-hash"));
        var profileRepository = new Mock<IUserProfileRepository>();
        var passwordHasher = new Mock<IPasswordHasher>();
        var tokenService = new Mock<IJwtTokenService>();
        var unitOfWork = PassThroughUnitOfWork();

        var handler = new RegisterUserCommandHandler(
            accountRepository.Object, profileRepository.Object, passwordHasher.Object, tokenService.Object, unitOfWork.Object);

        await Assert.ThrowsAsync<InvalidOperationException>(() => handler.Handle(SampleCommand(), CancellationToken.None));
    }
}
