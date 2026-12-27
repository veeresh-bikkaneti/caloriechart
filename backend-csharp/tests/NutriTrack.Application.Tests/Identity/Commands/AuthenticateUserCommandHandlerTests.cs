using Moq;
using NutriTrack.Application.Identity.Commands;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.Security;
using Xunit;

namespace NutriTrack.Application.Tests.Identity.Commands;

public class AuthenticateUserCommandHandlerTests
{
    [Fact]
    public async Task Handle_WithCorrectCredentials_RecordsLoginAndReturnsToken()
    {
        var account = UserAccount.Create("login-test@example.com", "hashed-password");
        var accountRepository = new Mock<IUserAccountRepository>();
        accountRepository
            .Setup(r => r.GetByEmailAsync("login-test@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync(account);
        var passwordHasher = new Mock<IPasswordHasher>();
        passwordHasher.Setup(h => h.Verify("correct-password", "hashed-password")).Returns(true);
        var tokenService = new Mock<IJwtTokenService>();
        tokenService.Setup(t => t.IssueToken(account.Id)).Returns("fake-jwt-token");

        var handler = new AuthenticateUserCommandHandler(accountRepository.Object, passwordHasher.Object, tokenService.Object);

        var result = await handler.Handle(new AuthenticateUserCommand("login-test@example.com", "correct-password"), CancellationToken.None);

        Assert.Equal("fake-jwt-token", result);
        Assert.NotNull(account.LastLoginAtUtc);
        accountRepository.Verify(r => r.UpdateAsync(account, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Handle_WithWrongPassword_ThrowsInvalidOperationException()
    {
        var account = UserAccount.Create("login-test@example.com", "hashed-password");
        var accountRepository = new Mock<IUserAccountRepository>();
        accountRepository
            .Setup(r => r.GetByEmailAsync("login-test@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync(account);
        var passwordHasher = new Mock<IPasswordHasher>();
        passwordHasher.Setup(h => h.Verify("wrong-password", "hashed-password")).Returns(false);
        var tokenService = new Mock<IJwtTokenService>();

        var handler = new AuthenticateUserCommandHandler(accountRepository.Object, passwordHasher.Object, tokenService.Object);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => handler.Handle(new AuthenticateUserCommand("login-test@example.com", "wrong-password"), CancellationToken.None));
    }

    [Fact]
    public async Task Handle_WithUnknownEmail_ThrowsInvalidOperationException()
    {
        var accountRepository = new Mock<IUserAccountRepository>();
        accountRepository
            .Setup(r => r.GetByEmailAsync("unknown@example.com", It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserAccount?)null);
        var passwordHasher = new Mock<IPasswordHasher>();
        var tokenService = new Mock<IJwtTokenService>();

        var handler = new AuthenticateUserCommandHandler(accountRepository.Object, passwordHasher.Object, tokenService.Object);

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => handler.Handle(new AuthenticateUserCommand("unknown@example.com", "any-password"), CancellationToken.None));
    }
}
