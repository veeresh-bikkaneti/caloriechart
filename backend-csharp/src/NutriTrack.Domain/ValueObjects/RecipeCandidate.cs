namespace NutriTrack.Domain.ValueObjects;

public sealed record RecipeCandidate(
    Guid Id,
    string Name,
    int Calories,
    int ProteinGrams,
    int CarbsGrams,
    int FatGrams,
    IReadOnlyList<string> AllergenTags);
