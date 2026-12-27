namespace NutriTrack.Domain.LlmGateway;

public sealed record CallCost(decimal InputCost, decimal OutputCost)
{
    public decimal TotalCost => InputCost + OutputCost;
}
