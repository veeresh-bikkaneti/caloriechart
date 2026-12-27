using NutriTrack.Infrastructure.Security;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Security;

public class BCryptPasswordHasherTests
{
    [Fact]
    public void Hash_ThenVerify_WithCorrectPassword_ReturnsTrue()
    {
        var hasher = new BCryptPasswordHasher();

        var hash = hasher.Hash("correct-horse-battery-staple");

        Assert.True(hasher.Verify("correct-horse-battery-staple", hash));
    }

    [Fact]
    public void Verify_WithWrongPassword_ReturnsFalse()
    {
        var hasher = new BCryptPasswordHasher();

        var hash = hasher.Hash("correct-horse-battery-staple");

        Assert.False(hasher.Verify("wrong-password", hash));
    }

    [Fact]
    public void Hash_ProducesDifferentOutputForSamePasswordEachTime()
    {
        var hasher = new BCryptPasswordHasher();

        var hash1 = hasher.Hash("same-password");
        var hash2 = hasher.Hash("same-password");

        Assert.NotEqual(hash1, hash2);
    }
}
