using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using NutriTrack.Domain.Entities;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Security;
using Xunit;

namespace NutriTrack.Api.Tests;

[Collection("ApiPostgres")]
public class LoginEndpointTests
{
    private readonly PostgresFixture _fixture;

    public LoginEndpointTests(PostgresFixture fixture)
    {
        _fixture = fixture;
    }

    private async Task SeedAccountAsync(string email, string plaintextPassword)
    {
        var options = new DbContextOptionsBuilder<NutriTrackDbContext>()
            .UseNpgsql(_fixture.ConnectionString)
            .Options;
        await using var context = new NutriTrackDbContext(options);
        var hasher = new BCryptPasswordHasher();
        context.UserAccounts.Add(UserAccount.Create(email, hasher.Hash(plaintextPassword)));
        await context.SaveChangesAsync();
    }

    [Fact]
    public async Task PostLogin_WithValidCredentials_ReturnsOkWithToken()
    {
        await SeedAccountAsync("login-endpoint-ok@example.com", "correct-password");
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = "login-endpoint-ok@example.com", password = "correct-password" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<LoginResponseDto>();
        Assert.False(string.IsNullOrWhiteSpace(body!.Token));
    }

    [Fact]
    public async Task PostLogin_WithWrongPassword_ReturnsUnauthorized()
    {
        await SeedAccountAsync("login-endpoint-bad@example.com", "correct-password");
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = "login-endpoint-bad@example.com", password = "wrong-password" });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private sealed record LoginResponseDto(string Token);
}
