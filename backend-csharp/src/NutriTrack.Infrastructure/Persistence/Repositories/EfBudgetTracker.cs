using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Infrastructure.Persistence;

namespace NutriTrack.Infrastructure.Persistence.Repositories;

public sealed class EfBudgetTracker : IBudgetTracker
{
    private readonly NutriTrackDbContext _context;

    public EfBudgetTracker(NutriTrackDbContext context)
    {
        _context = context;
    }

    public async Task RecordCallAsync(Guid userId, LlmProviderType provider, CallCost cost, CancellationToken cancellationToken)
    {
        var record = new AiCallRecord
        {
            Id = Guid.NewGuid(),
            UserAccountId = userId,
            Provider = provider,
            InputCost = cost.InputCost,
            OutputCost = cost.OutputCost,
            OccurredAtUtc = DateTimeOffset.UtcNow
        };

        await _context.AiCallRecords.AddAsync(record, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<decimal> GetSpendSinceAsync(Guid userId, DateTimeOffset since, CancellationToken cancellationToken)
    {
        var total = await _context.AiCallRecords
            .Where(r => r.UserAccountId == userId && r.OccurredAtUtc >= since)
            .SumAsync(r => (decimal?)(r.InputCost + r.OutputCost), cancellationToken);

        return total ?? 0m;
    }

    public Task<int> CountCallsSinceAsync(Guid userId, DateTimeOffset since, CancellationToken cancellationToken)
        => _context.AiCallRecords.CountAsync(r => r.UserAccountId == userId && r.OccurredAtUtc >= since, cancellationToken);
}
