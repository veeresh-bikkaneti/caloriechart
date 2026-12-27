using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.LlmGateway;

/// <summary>
/// Provider-agnostic LLM contract. Implementations must never be trusted
/// to enforce allergy/diet safety themselves — that validation happens in
/// a separate deterministic layer (Subsystem 5), regardless of provider.
/// </summary>
public interface ILLMProvider
{
    Task<string> ChatAsync(IReadOnlyList<LlmMessage> messages, CancellationToken cancellationToken);

    Task<PlanDraft> GeneratePlanAsync(
        string profileSummary,
        string memorySummary,
        IReadOnlyList<RecipeCandidate> candidates,
        CancellationToken cancellationToken);
}
