using NutriTrack.Domain.Entities;

namespace NutriTrack.Domain.Repositories;

public interface IFoodLogRepository
{
    Task AddAsync(FoodLog foodLog, CancellationToken cancellationToken);
    Task<IReadOnlyList<FoodLog>> ListByUserAccountIdAsync(Guid userAccountId, CancellationToken cancellationToken);
}
