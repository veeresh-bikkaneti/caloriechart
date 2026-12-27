namespace NutriTrack.Domain.LlmGateway;

/// <summary>
/// Port for recording and querying AI spend per user. Implemented in
/// Subsystem 2 (Identity & Access) against a real Postgres table — see
/// EfBudgetTracker.
/// </summary>
public interface IBudgetTracker
{
    Task RecordCallAsync(Guid userId, LlmProviderType provider, CallCost cost, CancellationToken cancellationToken);

    Task<decimal> GetSpendSinceAsync(Guid userId, DateTimeOffset since, CancellationToken cancellationToken);

    Task<int> CountCallsSinceAsync(Guid userId, DateTimeOffset since, CancellationToken cancellationToken);
}
