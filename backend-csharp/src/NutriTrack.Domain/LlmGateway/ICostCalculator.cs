namespace NutriTrack.Domain.LlmGateway;

public interface ICostCalculator
{
    CallCost Calculate(ProviderRateCard rateCard, int inputTokens, int outputTokens);
}
