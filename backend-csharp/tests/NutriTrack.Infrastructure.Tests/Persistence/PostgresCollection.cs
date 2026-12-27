using Xunit;

namespace NutriTrack.Infrastructure.Tests.Persistence;

[CollectionDefinition("Postgres")]
public sealed class PostgresCollection : ICollectionFixture<PostgresFixture>
{
}
