namespace NutriTrack.Domain.LlmGateway;

/// <summary>
/// Skips the LLM call when nothing changed since the last call, or when a
/// deterministic rule-based path already covers the case — the AI Cost
/// Discipline guard from the clean-architecture design spec.
/// </summary>
public sealed class AiCallPolicy
{
    public bool ShouldCallLlm(bool contentChangedSinceLastCall, bool ruleBasedPathSufficient)
    {
        if (!contentChangedSinceLastCall)
        {
            return false;
        }

        return !ruleBasedPathSufficient;
    }
}
