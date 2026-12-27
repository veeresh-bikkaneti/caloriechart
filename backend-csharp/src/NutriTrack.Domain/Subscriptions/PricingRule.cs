using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.Subscriptions;

/// <summary>
/// Computes an internal cost figure for spend tracking (e.g. IBudgetTracker
/// entries) — not a customer-facing invoice. No payment processor exists in
/// this codebase yet; billing integration is a future iteration.
/// </summary>
public static class PricingRule
{
    private const decimal ByokDiscountMultiplier = 0.5m;

    public static decimal ApplyDiscount(SubscriptionTier tier, decimal standardCost)
    {
        return tier switch
        {
            SubscriptionTier.Byok => standardCost * ByokDiscountMultiplier,
            SubscriptionTier.Free => standardCost,
            SubscriptionTier.Managed => standardCost,
            _ => throw new ArgumentOutOfRangeException(nameof(tier), tier, "Unknown subscription tier")
        };
    }
}
