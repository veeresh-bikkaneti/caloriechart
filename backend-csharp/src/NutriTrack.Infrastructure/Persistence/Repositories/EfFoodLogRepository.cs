using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using NutriTrack.Infrastructure.Persistence;

namespace NutriTrack.Infrastructure.Persistence.Repositories;

public sealed class EfFoodLogRepository : IFoodLogRepository
{
    private readonly NutriTrackDbContext _context;

    public EfFoodLogRepository(NutriTrackDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(FoodLog foodLog, CancellationToken cancellationToken)
    {
        await _context.FoodLogs.AddAsync(foodLog, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<FoodLog>> ListByUserAccountIdAsync(Guid userAccountId, CancellationToken cancellationToken)
    {
        return await _context.FoodLogs
            .Where(f => f.UserAccountId == userAccountId)
            .OrderByDescending(f => f.LoggedAtUtc)
            .ToListAsync(cancellationToken);
    }
}
