using NutriTrack.Domain.Entities;
using Xunit;

namespace NutriTrack.Domain.Tests.Entities;

public class UserAccountTests
{
    [Fact]
    public void Create_WithValidEmailAndHash_CreatesAccountWithNoLoginYet()
    {
        var account = UserAccount.Create("user@example.com", "hashed-password");

        Assert.NotEqual(Guid.Empty, account.Id);
        Assert.Equal("user@example.com", account.Email);
        Assert.Equal("hashed-password", account.PasswordHash);
        Assert.Null(account.LastLoginAtUtc);
        Assert.True(account.CreatedAtUtc <= DateTimeOffset.UtcNow);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Create_WithBlankEmail_ThrowsArgumentException(string? email)
    {
        Assert.Throws<ArgumentException>(() => UserAccount.Create(email!, "hashed-password"));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Create_WithBlankPasswordHash_ThrowsArgumentException(string? passwordHash)
    {
        Assert.Throws<ArgumentException>(() => UserAccount.Create("user@example.com", passwordHash!));
    }

    [Fact]
    public void RecordLogin_SetsLastLoginAtUtc()
    {
        var account = UserAccount.Create("user@example.com", "hashed-password");
        var loginTime = new DateTimeOffset(2026, 7, 5, 12, 0, 0, TimeSpan.Zero);

        account.RecordLogin(loginTime);

        Assert.Equal(loginTime, account.LastLoginAtUtc);
    }
}
