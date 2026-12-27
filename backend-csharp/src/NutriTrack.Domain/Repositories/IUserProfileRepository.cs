using NutriTrack.Domain.Entities;

namespace NutriTrack.Domain.Repositories;

public interface IUserProfileRepository
{
    Task<UserProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken);
    Task<UserProfile?> GetByEmailAsync(string email, CancellationToken cancellationToken);
    Task AddAsync(UserProfile userProfile, CancellationToken cancellationToken);
    Task UpdateAsync(UserProfile userProfile, CancellationToken cancellationToken);
}
