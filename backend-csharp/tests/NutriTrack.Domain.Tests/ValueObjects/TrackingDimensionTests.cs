using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.ValueObjects;

public class TrackingDimensionTests
{
    [Fact]
    public void CanCombineMultipleDimensionsWithFlags()
    {
        var combined = TrackingDimension.Calories | TrackingDimension.Sleep;

        Assert.True(combined.HasFlag(TrackingDimension.Calories));
        Assert.True(combined.HasFlag(TrackingDimension.Sleep));
        Assert.False(combined.HasFlag(TrackingDimension.Workout));
    }

    [Fact]
    public void QualityScoreOnly_DoesNotImplyCaloriesOrMacros()
    {
        var qualityOnly = TrackingDimension.QualityScore;

        Assert.False(qualityOnly.HasFlag(TrackingDimension.Calories));
        Assert.False(qualityOnly.HasFlag(TrackingDimension.Macros));
    }
}
