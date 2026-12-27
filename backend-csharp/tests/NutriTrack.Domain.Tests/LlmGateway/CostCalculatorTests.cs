using NutriTrack.Domain.LlmGateway;
using Xunit;

namespace NutriTrack.Domain.Tests.LlmGateway;

public class CostCalculatorTests
{
    private readonly CostCalculator _calculator = new();

    [Fact]
    public void Calculate_OneMillionInputTokens_ChargesFullInputRate()
    {
        var rateCard = new ProviderRateCard(LlmProviderType.Anthropic, "claude-sonnet-5", 3.00m, 15.00m);

        var cost = _calculator.Calculate(rateCard, inputTokens: 1_000_000, outputTokens: 0);

        Assert.Equal(3.00m, cost.InputCost);
        Assert.Equal(0m, cost.OutputCost);
        Assert.Equal(3.00m, cost.TotalCost);
    }

    [Fact]
    public void Calculate_HalfMillionOutputTokens_ChargesHalfOutputRate()
    {
        var rateCard = new ProviderRateCard(LlmProviderType.Anthropic, "claude-sonnet-5", 3.00m, 15.00m);

        var cost = _calculator.Calculate(rateCard, inputTokens: 0, outputTokens: 500_000);

        Assert.Equal(7.50m, cost.OutputCost);
        Assert.Equal(7.50m, cost.TotalCost);
    }

    [Fact]
    public void Calculate_ZeroTokens_ReturnsZeroCost()
    {
        var rateCard = new ProviderRateCard(LlmProviderType.OpenAi, "gpt-5", 5.00m, 20.00m);

        var cost = _calculator.Calculate(rateCard, inputTokens: 0, outputTokens: 0);

        Assert.Equal(0m, cost.TotalCost);
    }
}
