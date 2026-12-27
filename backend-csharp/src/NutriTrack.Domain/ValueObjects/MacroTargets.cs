namespace NutriTrack.Domain.ValueObjects;

public sealed record MacroTargets(int Calories, int ProteinGrams, int CarbsGrams, int FatGrams)
{
    public static MacroTargets Zero => new(0, 0, 0, 0);
}
