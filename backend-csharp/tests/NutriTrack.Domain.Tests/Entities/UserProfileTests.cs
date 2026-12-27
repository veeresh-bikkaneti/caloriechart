using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.Entities;

public class UserProfileTests
{
    private static UserGoals SampleGoals() => new(TargetWeightKg: 70, CurrentWeightKg: 80, Direction: GoalDirection.Cut);

    [Fact]
    public void Create_WithValidEmail_CreatesProfileWithFreeTier()
    {
        var userAccountId = Guid.NewGuid();

        var profile = UserProfile.Create(
            userAccountId,
            "user@example.com",
            SampleGoals(),
            DietProtocolType.MacroOnly,
            TrackingDimension.Calories | TrackingDimension.Macros);

        Assert.Equal(userAccountId, profile.UserAccountId);
        Assert.Equal("user@example.com", profile.Email);
        Assert.Equal(SubscriptionTier.Free, profile.Tier);
        Assert.Equal(DietProtocolType.MacroOnly, profile.ActiveDietProtocol);
        Assert.True(profile.TrackingDimensions.HasFlag(TrackingDimension.Calories));
        Assert.NotEqual(Guid.Empty, profile.Id);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    public void Create_WithBlankEmail_ThrowsArgumentException(string? email)
    {
        Assert.Throws<ArgumentException>(() =>
            UserProfile.Create(Guid.NewGuid(), email!, SampleGoals(), DietProtocolType.MacroOnly, TrackingDimension.Calories));
    }

    [Fact]
    public void Create_WithEmptyUserAccountId_ThrowsArgumentException()
    {
        Assert.Throws<ArgumentException>(() =>
            UserProfile.Create(Guid.Empty, "user@example.com", SampleGoals(), DietProtocolType.MacroOnly, TrackingDimension.Calories));
    }

    [Fact]
    public void ChangeDietProtocol_UpdatesActiveDietProtocol()
    {
        var profile = UserProfile.Create(Guid.NewGuid(), "user@example.com", SampleGoals(), DietProtocolType.MacroOnly, TrackingDimension.Calories);

        profile.ChangeDietProtocol(DietProtocolType.Keto);

        Assert.Equal(DietProtocolType.Keto, profile.ActiveDietProtocol);
    }

    [Fact]
    public void ChangeTrackingDimensions_UpdatesTrackingDimensionsIndependentlyOfDietProtocol()
    {
        var profile = UserProfile.Create(Guid.NewGuid(), "user@example.com", SampleGoals(), DietProtocolType.QualityScoreOnly, TrackingDimension.QualityScore);

        profile.ChangeTrackingDimensions(TrackingDimension.QualityScore | TrackingDimension.Sleep | TrackingDimension.Workout);

        Assert.Equal(DietProtocolType.QualityScoreOnly, profile.ActiveDietProtocol);
        Assert.True(profile.TrackingDimensions.HasFlag(TrackingDimension.Sleep));
        Assert.True(profile.TrackingDimensions.HasFlag(TrackingDimension.Workout));
    }
}
