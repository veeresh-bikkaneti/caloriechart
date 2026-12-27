using NutriTrack.Domain.LlmGateway;

namespace NutriTrack.Infrastructure.Persistence;

public sealed class AiCallRecord
{
    public Guid Id { get; set; }
    public Guid UserAccountId { get; set; }
    public LlmProviderType Provider { get; set; }
    public decimal InputCost { get; set; }
    public decimal OutputCost { get; set; }
    public DateTimeOffset OccurredAtUtc { get; set; }
}
