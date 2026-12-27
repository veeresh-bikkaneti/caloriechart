using Microsoft.EntityFrameworkCore;
using NutriTrack.Infrastructure.Persistence;
using Testcontainers.PostgreSql;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence;

public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:16-alpine")
        .Build();

    public string ConnectionString => _container.GetConnectionString();

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        // MigrateAsync (not EnsureCreatedAsync): the two are mutually
        // incompatible in EF Core, and the point of testing against a real
        // container is to exercise the actual migrations Task 5/9 generate —
        // EnsureCreatedAsync would build schema straight from the model and
        // never run them, silently defeating that.
        await using var context = new NutriTrackDbContext(options);
        await context.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        await _container.DisposeAsync();
    }
}
