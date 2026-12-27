using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence.Repositories;

[Collection("Postgres")]
public class EfUserAccountRepositoryTests
{
    private readonly PostgresFixture _fixture;

    public EfUserAccountRepositoryTests(PostgresFixture fixture)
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
    public async Task AddAsync_ThenGetByIdAsync_ReturnsTheSameAccount()
    {
        await using var context = CreateContext();
        var repository = new EfUserAccountRepository(context);
        var account = UserAccount.Create("repo-test-1@example.com", "hashed-password");

        await repository.AddAsync(account, CancellationToken.None);
        var found = await repository.GetByIdAsync(account.Id, CancellationToken.None);

        Assert.NotNull(found);
        Assert.Equal("repo-test-1@example.com", found!.Email);
    }

    [Fact]
    public async Task GetByEmailAsync_WithNoMatchingAccount_ReturnsNull()
    {
        await using var context = CreateContext();
        var repository = new EfUserAccountRepository(context);

        var found = await repository.GetByEmailAsync("no-such-user@example.com", CancellationToken.None);

        Assert.Null(found);
    }

    [Fact]
    public async Task UpdateAsync_PersistsRecordedLogin()
    {
        await using var context = CreateContext();
        var repository = new EfUserAccountRepository(context);
        var account = UserAccount.Create("repo-test-2@example.com", "hashed-password");
        await repository.AddAsync(account, CancellationToken.None);

        var loginTime = new DateTimeOffset(2026, 7, 5, 9, 30, 0, TimeSpan.Zero);
        account.RecordLogin(loginTime);
        await repository.UpdateAsync(account, CancellationToken.None);

        await using var verifyContext = CreateContext();
        var verifyRepository = new EfUserAccountRepository(verifyContext);
        var reloaded = await verifyRepository.GetByIdAsync(account.Id, CancellationToken.None);

        Assert.Equal(loginTime, reloaded!.LastLoginAtUtc);
    }

    [Fact]
    public async Task AddAsync_WithDuplicateEmail_ThrowsDbUpdateException()
    {
        const string email = "repo-test-duplicate@example.com";

        await using var context = CreateContext();
        var repository = new EfUserAccountRepository(context);
        await repository.AddAsync(UserAccount.Create(email, "hash-one"), CancellationToken.None);

        await using var secondContext = CreateContext();
        var secondRepository = new EfUserAccountRepository(secondContext);

        await Assert.ThrowsAsync<DbUpdateException>(
            () => secondRepository.AddAsync(UserAccount.Create(email, "hash-two"), CancellationToken.None));
    }
}
