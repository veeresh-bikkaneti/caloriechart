using NutriTrack.Domain.Entities;
using Xunit;

namespace NutriTrack.Domain.Tests.Entities;

public class FoodLogTests
{
    [Fact]
    public void Create_WithValidInput_CreatesFoodLog()
    {
        var userAccountId = Guid.NewGuid();
        var loggedAt = new DateTimeOffset(2026, 7, 5, 12, 0, 0, TimeSpan.Zero);

        var foodLog = FoodLog.Create(userAccountId, "Grilled chicken breast", 250, loggedAt);

        Assert.NotEqual(Guid.Empty, foodLog.Id);
        Assert.Equal(userAccountId, foodLog.UserAccountId);
        Assert.Equal("Grilled chicken breast", foodLog.Description);
        Assert.Equal(250, foodLog.Calories);
        Assert.Equal(loggedAt, foodLog.LoggedAtUtc);
    }

    [Fact]
    public void Create_WithEmptyUserAccountId_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() => FoodLog.Create(Guid.Empty, "Apple", 95, DateTimeOffset.UtcNow));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Create_WithBlankDescription_ThrowsArgumentException(string? description)
    {
        Assert.Throws<ArgumentException>(() => FoodLog.Create(Guid.NewGuid(), description!, 100, DateTimeOffset.UtcNow));
    }

    [Fact]
    public void Create_WithNegativeCalories_ThrowsArgumentOutOfRangeException()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => FoodLog.Create(Guid.NewGuid(), "Apple", -1, DateTimeOffset.UtcNow));
    }
}
