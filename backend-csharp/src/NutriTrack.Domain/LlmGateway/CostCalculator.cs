namespace NutriTrack.Domain.LlmGateway;

public sealed class CostCalculator : ICostCalculator
{
    public CallCost Calculate(ProviderRateCard rateCard, int inputTokens, int outputTokens)
    {
        var inputCost = inputTokens / 1_000_000m * rateCard.InputPricePerMillionTokens;
        var outputCost = outputTokens / 1_000_000m * rateCard.OutputPricePerMillionTokens;
        return new CallCost(inputCost, outputCost);
    }
}
