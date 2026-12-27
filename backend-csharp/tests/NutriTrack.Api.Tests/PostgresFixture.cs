using Microsoft.EntityFrameworkCore;
using NutriTrack.Infrastructure.Persistence;
using Testcontainers.PostgreSql;
using Xunit;

namespace NutriTrack.Api.Tests;

public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder("postgres:16-alpine").Build();

    public string ConnectionString => _container.GetConnectionString();

    public async Task InitializeAsync()
    {
        await _container.StartAsync();

        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql(ConnectionString)
            .Options;

        await using var context = new NutriTrackDbContext(options);
        await context.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        await _container.DisposeAsync();
    }
}

[CollectionDefinition("ApiPostgres")]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>
{
}
