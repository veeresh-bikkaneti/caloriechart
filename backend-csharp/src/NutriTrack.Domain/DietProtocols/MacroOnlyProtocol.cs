using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.DietProtocols;

public sealed class MacroOnlyProtocol : IDietProtocol
{
    public string Name => "MacroOnly";

    public MacroTargets ComputeTargets(UserGoals goals)
    {
        var maintenanceCalories = goals.CurrentWeightKg * 24;
        var targetCalories = goals.Direction switch
        {
            GoalDirection.Cut => (int)(maintenanceCalories * 0.8),
            GoalDirection.Bulk => (int)(maintenanceCalories * 1.15),
            _ => maintenanceCalories
        };

        var proteinGrams = (int)(targetCalories * 0.30 / 4);
        var carbsGrams = (int)(targetCalories * 0.40 / 4);
        var fatGrams = (int)(targetCalories * 0.30 / 9);

        return new MacroTargets(targetCalories, proteinGrams, carbsGrams, fatGrams);
    }

    public IReadOnlyList<RecipeCandidate> FilterCandidates(IReadOnlyList<RecipeCandidate> candidates)
    {
        return candidates;
    }
}
