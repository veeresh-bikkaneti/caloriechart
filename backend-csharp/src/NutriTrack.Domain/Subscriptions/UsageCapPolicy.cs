using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.Subscriptions;

public static class UsageCapPolicy
{
    public static bool IsWithinLogCap(SubscriptionTier tier, int logsToday, UsageCaps caps)
    {
        if (tier != SubscriptionTier.Free)
        {
            return true;
        }

        return logsToday < caps.MaxLogsPerDay;
    }

    public static bool IsWithinAiCallCap(SubscriptionTier tier, int aiCallsThisWeek, UsageCaps caps)
    {
        if (tier != SubscriptionTier.Free)
        {
            return true;
        }

        return aiCallsThisWeek < caps.MaxAiCallsPerWeek;
    }
}
