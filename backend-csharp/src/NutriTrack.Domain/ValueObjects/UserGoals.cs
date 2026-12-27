namespace NutriTrack.Domain.ValueObjects;

public sealed record UserGoals(int TargetWeightKg, int CurrentWeightKg, GoalDirection Direction);

public enum GoalDirection
{
    Cut,
    Maintain,
    Bulk
}
