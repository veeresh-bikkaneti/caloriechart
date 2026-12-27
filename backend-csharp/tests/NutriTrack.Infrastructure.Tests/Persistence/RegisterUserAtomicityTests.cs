using Microsoft.EntityFrameworkCore;
using NutriTrack.Application.Identity.Commands;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.ValueObjects;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using NutriTrack.Infrastructure.Security;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence;

[Collection("Postgres")]
public class RegisterUserAtomicityTests
{
    private readonly PostgresFixture _fixture;

    public RegisterUserAtomicityTests(PostgresFixture fixture)
    {
        _fixture = fixture;
    }

    private sealed class ThrowingUserProfileRepository : IUserProfileRepository
    {
        public Task<UserProfile?> GetByIdAsync(Guid id, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task<UserProfile?> GetByEmailAsync(string email, CancellationToken cancellationToken) => throw new NotSupportedException();
        public Task AddAsync(UserProfile userProfile, CancellationToken cancellationToken) => throw new InvalidOperationException("simulated profile write failure");
        public Task UpdateAsync(UserProfile userProfile, CancellationToken cancellationToken) => throw new NotSupportedException();
    }

    [Fact]
    public async Task Handle_WhenProfileWriteFails_RollsBackTheAccountWriteToo()
    {
        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql(_fixture.ConnectionString)
            .Options;
        await using var context = new NutriTrackDbContext(options);

        var accountRepository = new EfUserAccountRepository(context);
        var profileRepository = new ThrowingUserProfileRepository();
        var passwordHasher = new BCryptPasswordHasher();
        var tokenService = new JwtTokenService("atomicity-test-signing-secret-32-bytes!", TimeSpan.FromMinutes(60));
        var unitOfWork = new EfUnitOfWork(context);
        const string email = "atomicity-test@example.com";

        var command = new RegisterUserCommand(
            email,
            "plaintext-password",
            new UserGoals(TargetWeightKg: 70, CurrentWeightKg: 80, Direction: GoalDirection.Cut),
            DietProtocolType.MacroOnly,
            TrackingDimension.Calories);

        var handler = new RegisterUserCommandHandler(accountRepository, profileRepository, passwordHasher, tokenService, unitOfWork);

        await Assert.ThrowsAsync<InvalidOperationException>(() => handler.Handle(command, CancellationToken.None));

        await using var verifyContext = new NutriTrackDbContext(options);
        var verifyRepository = new EfUserAccountRepository(verifyContext);
        var found = await verifyRepository.GetByEmailAsync(email, CancellationToken.None);

        Assert.Null(found);
    }
}
