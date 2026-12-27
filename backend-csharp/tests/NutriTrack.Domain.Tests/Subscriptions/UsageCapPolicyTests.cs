using NutriTrack.Domain.Subscriptions;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.Subscriptions;

public class UsageCapPolicyTests
{
    private static readonly UsageCaps TestCaps = new(MaxLogsPerDay: 5, MaxAiCallsPerWeek: 10);

    [Fact]
    public void IsWithinLogCap_ForFreeTierUnderCap_ReturnsTrue()
    {
        Assert.True(UsageCapPolicy.IsWithinLogCap(SubscriptionTier.Free, logsToday: 4, TestCaps));
    }

    [Fact]
    public void IsWithinLogCap_ForFreeTierAtCap_ReturnsFalse()
    {
        Assert.False(UsageCapPolicy.IsWithinLogCap(SubscriptionTier.Free, logsToday: 5, TestCaps));
    }

    [Theory]
    [InlineData(SubscriptionTier.Byok)]
    [InlineData(SubscriptionTier.Managed)]
    public void IsWithinLogCap_ForNonFreeTierOverCap_StillReturnsTrue(SubscriptionTier tier)
    {
        Assert.True(UsageCapPolicy.IsWithinLogCap(tier, logsToday: 999, TestCaps));
    }

    [Fact]
    public void IsWithinAiCallCap_ForFreeTierUnderCap_ReturnsTrue()
    {
        Assert.True(UsageCapPolicy.IsWithinAiCallCap(SubscriptionTier.Free, aiCallsThisWeek: 9, TestCaps));
    }

    [Fact]
    public void IsWithinAiCallCap_ForFreeTierAtCap_ReturnsFalse()
    {
        Assert.False(UsageCapPolicy.IsWithinAiCallCap(SubscriptionTier.Free, aiCallsThisWeek: 10, TestCaps));
    }
}
