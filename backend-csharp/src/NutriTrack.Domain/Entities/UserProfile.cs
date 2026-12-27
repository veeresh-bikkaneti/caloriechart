using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.Entities;

public sealed class UserProfile
{
    public Guid Id { get; }
    public Guid UserAccountId { get; }
    public string Email { get; private set; }
    public UserGoals Goals { get; private set; }
    public DietProtocolType ActiveDietProtocol { get; private set; }
    public TrackingDimension TrackingDimensions { get; private set; }
    public SubscriptionTier Tier { get; private set; }

    private UserProfile(
        Guid id,
        Guid userAccountId,
        string email,
        UserGoals goals,
        DietProtocolType activeDietProtocol,
        TrackingDimension trackingDimensions,
        SubscriptionTier tier)
    {
        Id = id;
        UserAccountId = userAccountId;
        Email = email;
        Goals = goals;
        ActiveDietProtocol = activeDietProtocol;
        TrackingDimensions = trackingDimensions;
        Tier = tier;
    }

    // EF Core materialization constructor only. EF Core 9's ConstructorBindingConvention
    // cannot bind a ComplexProperty (UserGoals) through the owning entity's constructor
    // (dotnet/efcore#31621, open/blocked). Providing this parameterless constructor makes
    // EF prefer it and fall back to setting properties via reflection instead. Application
    // code must never call this directly — use UserProfile.Create(...).
    private UserProfile()
    {
        Email = null!;
        Goals = null!;
    }

    public static UserProfile Create(
        Guid userAccountId,
        string email,
        UserGoals goals,
        DietProtocolType dietProtocol,
        TrackingDimension trackingDimensions)
    {
        if (userAccountId == Guid.Empty)
        {
            throw new ArgumentException("UserAccountId is required", nameof(userAccountId));
        }

        if (string.IsNullOrWhiteSpace(email))
        {
            throw new ArgumentException("Email is required", nameof(email));
        }

        return new UserProfile(Guid.NewGuid(), userAccountId, email, goals, dietProtocol, trackingDimensions, SubscriptionTier.Free);
    }

    public void ChangeDietProtocol(DietProtocolType dietProtocol)
    {
        ActiveDietProtocol = dietProtocol;
    }

    public void ChangeTrackingDimensions(TrackingDimension trackingDimensions)
    {
        TrackingDimensions = trackingDimensions;
    }
}
