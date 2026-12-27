using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using NutriTrack.Infrastructure.Persistence;

namespace NutriTrack.Infrastructure.Persistence.Repositories;

public sealed class EfUserAccountRepository : IUserAccountRepository
{
    private readonly NutriTrackDbContext _context;

    public EfUserAccountRepository(NutriTrackDbContext context)
    {
        _context = context;
    }

    public Task<UserAccount?> GetByIdAsync(Guid id, CancellationToken cancellationToken)
        => _context.UserAccounts.SingleOrDefaultAsync(a => a.Id == id, cancellationToken);

    public Task<UserAccount?> GetByEmailAsync(string email, CancellationToken cancellationToken)
        => _context.UserAccounts.SingleOrDefaultAsync(a => a.Email == email, cancellationToken);

    public async Task AddAsync(UserAccount userAccount, CancellationToken cancellationToken)
    {
        await _context.UserAccounts.AddAsync(userAccount, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task UpdateAsync(UserAccount userAccount, CancellationToken cancellationToken)
    {
        _context.UserAccounts.Update(userAccount);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
