namespace NutriTrack.Domain.LlmGateway;

/// <summary>
/// Per-model $/1M-token pricing. Values are seeded at deploy time from
/// configuration (see NutriTrack.Infrastructure), not compiled as constants —
/// provider pricing changes without a code deploy.
/// </summary>
public sealed record ProviderRateCard(
    LlmProviderType Provider,
    string ModelId,
    decimal InputPricePerMillionTokens,
    decimal OutputPricePerMillionTokens);
