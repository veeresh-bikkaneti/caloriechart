using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.DietProtocols;

/// <summary>
/// Strategy interface for diet protocols (macro-only, keto, vegan, quality-score-only, etc.).
/// FilterCandidates applies protocol-specific rules only (e.g. keto excludes high-carb
/// recipes) — it never enforces allergy/safety constraints, which stay in the
/// deterministic hard-safety validator (Subsystem 5, not this interface).
/// </summary>
public interface IDietProtocol
{
    string Name { get; }
    MacroTargets ComputeTargets(UserGoals goals);
    IReadOnlyList<RecipeCandidate> FilterCandidates(IReadOnlyList<RecipeCandidate> candidates);
}
