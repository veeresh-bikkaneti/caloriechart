using NutriTrack.Domain.Entities;

namespace NutriTrack.Domain.Repositories;

public interface IUserAccountRepository
{
    Task<UserAccount?> GetByIdAsync(Guid id, CancellationToken cancellationToken);
    Task<UserAccount?> GetByEmailAsync(string email, CancellationToken cancellationToken);
    Task AddAsync(UserAccount userAccount, CancellationToken cancellationToken);
    Task UpdateAsync(UserAccount userAccount, CancellationToken cancellationToken);
}
