namespace NutriTrack.Domain.ValueObjects;

[Flags]
public enum TrackingDimension
{
    None = 0,
    Calories = 1 << 0,
    Macros = 1 << 1,
    QualityScore = 1 << 2,
    Sleep = 1 << 3,
    Workout = 1 << 4,
    Water = 1 << 5,
    Weight = 1 << 6
}
