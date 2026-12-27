using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.ValueObjects;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence.Repositories;

[Collection("Postgres")]
public class EfUserProfileRepositoryTests
{
    private readonly PostgresFixture _fixture;

    public EfUserProfileRepositoryTests(PostgresFixture fixture)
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

    private static UserGoals SampleGoals() => new(TargetWeightKg: 70, CurrentWeightKg: 80, Direction: GoalDirection.Cut);

    [Fact]
    public async Task AddAsync_ThenGetByIdAsync_ReturnsTheSameProfile()
    {
        await using var context = CreateContext();
        var repository = new EfUserProfileRepository(context);
        var profile = UserProfile.Create(Guid.NewGuid(), "profile-test-1@example.com", SampleGoals(), DietProtocolType.MacroOnly, TrackingDimension.Calories);

        await repository.AddAsync(profile, CancellationToken.None);
        var found = await repository.GetByIdAsync(profile.Id, CancellationToken.None);

        Assert.NotNull(found);
        Assert.Equal("profile-test-1@example.com", found!.Email);
        Assert.Equal(profile.UserAccountId, found.UserAccountId);
        Assert.Equal(70, found.Goals.TargetWeightKg);
    }

    [Fact]
    public async Task UpdateAsync_PersistsDietProtocolChange()
    {
        await using var context = CreateContext();
        var repository = new EfUserProfileRepository(context);
        var profile = UserProfile.Create(Guid.NewGuid(), "profile-test-2@example.com", SampleGoals(), DietProtocolType.MacroOnly, TrackingDimension.Calories);
        await repository.AddAsync(profile, CancellationToken.None);

        profile.ChangeDietProtocol(DietProtocolType.Keto);
        await repository.UpdateAsync(profile, CancellationToken.None);

        await using var verifyContext = CreateContext();
        var verifyRepository = new EfUserProfileRepository(verifyContext);
        var reloaded = await verifyRepository.GetByIdAsync(profile.Id, CancellationToken.None);

        Assert.Equal(DietProtocolType.Keto, reloaded!.ActiveDietProtocol);
    }
}
