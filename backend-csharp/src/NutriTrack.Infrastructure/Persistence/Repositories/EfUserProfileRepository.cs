using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using NutriTrack.Infrastructure.Persistence;

namespace NutriTrack.Infrastructure.Persistence.Repositories;

public sealed class EfUserProfileRepository : IUserProfileRepository
{
    private readonly NutriTrackDbContext _context;

    public EfUserProfileRepository(NutriTrackDbContext context)
    {
        _context = context;
    }

    public Task<UserProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        => _context.UserProfiles.SingleOrDefaultAsync(p => p.Id == id, cancellationToken);

    public Task<UserProfile?> GetByEmailAsync(string email, CancellationToken cancellationToken)
        => _context.UserProfiles.SingleOrDefaultAsync(p => p.Email == email, cancellationToken);

    public async Task AddAsync(UserProfile userProfile, CancellationToken cancellationToken)
    {
        await _context.UserProfiles.AddAsync(userProfile, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task UpdateAsync(UserProfile userProfile, CancellationToken cancellationToken)
    {
        _context.UserProfiles.Update(userProfile);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
