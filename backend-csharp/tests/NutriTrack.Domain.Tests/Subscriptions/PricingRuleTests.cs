using NutriTrack.Domain.Subscriptions;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.Subscriptions;

public class PricingRuleTests
{
    [Fact]
    public void ApplyDiscount_ForByokTier_Returns50PercentOfStandardCost()
    {
        var discounted = PricingRule.ApplyDiscount(SubscriptionTier.Byok, standardCost: 1.00m);

        Assert.Equal(0.50m, discounted);
    }

    [Fact]
    public void ApplyDiscount_ForManagedTier_ReturnsStandardCostUnchanged()
    {
        var discounted = PricingRule.ApplyDiscount(SubscriptionTier.Managed, standardCost: 1.00m);

        Assert.Equal(1.00m, discounted);
    }

    [Fact]
    public void ApplyDiscount_ForFreeTier_ReturnsStandardCostUnchanged()
    {
        var discounted = PricingRule.ApplyDiscount(SubscriptionTier.Free, standardCost: 1.00m);

        Assert.Equal(1.00m, discounted);
    }
}
