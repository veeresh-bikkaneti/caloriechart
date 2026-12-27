using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence;

[Collection("Postgres")]
public class EfUnitOfWorkTests
{
    private readonly PostgresFixture _fixture;

    public EfUnitOfWorkTests(PostgresFixture fixture)
    {
        _fixture = fixture;
    }

    private NutriTrackDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql(_fixture.ConnectionString)
            .Options;

        return new NutriTrackDbContext(options);
    }

    [Fact]
    public async Task ExecuteInTransactionAsync_WhenOperationSucceeds_CommitsAllWrites()
    {
        await using var context = CreateContext();
        var unitOfWork = new EfUnitOfWork(context);
        var accountRepository = new EfUserAccountRepository(context);
        const string email = "uow-commit-test@example.com";

        var accountId = await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var account = UserAccount.Create(email, "hashed-password");
            await accountRepository.AddAsync(account, ct);
            return account.Id;
        }, CancellationToken.None);

        await using var verifyContext = CreateContext();
        var verifyRepository = new EfUserAccountRepository(verifyContext);
        var found = await verifyRepository.GetByIdAsync(accountId, CancellationToken.None);

        Assert.NotNull(found);
        Assert.Equal(email, found!.Email);
    }

    [Fact]
    public async Task ExecuteInTransactionAsync_WhenOperationThrowsAfterAWrite_RollsBackTheWrite()
    {
        await using var context = CreateContext();
        var unitOfWork = new EfUnitOfWork(context);
        var accountRepository = new EfUserAccountRepository(context);
        const string email = "uow-rollback-test@example.com";

        await Assert.ThrowsAsync<InvalidOperationException>(() => unitOfWork.ExecuteInTransactionAsync<Guid>(async ct =>
        {
            var account = UserAccount.Create(email, "hashed-password");
            await accountRepository.AddAsync(account, ct);
            throw new InvalidOperationException("simulated failure after first write");
        }, CancellationToken.None));

        await using var verifyContext = CreateContext();
        var verifyRepository = new EfUserAccountRepository(verifyContext);
        var found = await verifyRepository.GetByEmailAsync(email, CancellationToken.None);

        Assert.Null(found);
    }
}
