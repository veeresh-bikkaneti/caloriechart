using System.Net;
using System.Net.Http.Json;
using Xunit;

namespace NutriTrack.Api.Tests;

[Collection("ApiPostgres")]
public class RegisterEndpointTests
{
    private readonly PostgresFixture _fixture;

    public RegisterEndpointTests(PostgresFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task PostRegister_WithNewEmail_ReturnsOkWithToken()
    {
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            email = "register-endpoint-ok@example.com",
            password = "plaintext-password",
            goals = new { targetWeightKg = 70, currentWeightKg = 80, direction = 0 },
            dietProtocol = 0,
            trackingDimensions = 1
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<RegisterResponseDto>();
        Assert.False(string.IsNullOrWhiteSpace(body!.Token));
    }

    [Fact]
    public async Task PostRegister_WithDuplicateEmail_ReturnsConflict()
    {
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();
        var payload = new
        {
            email = "register-endpoint-dup@example.com",
            password = "plaintext-password",
            goals = new { targetWeightKg = 70, currentWeightKg = 80, direction = 0 },
            dietProtocol = 0,
            trackingDimensions = 1
        };
        await client.PostAsJsonAsync("/api/auth/register", payload);

        var response = await client.PostAsJsonAsync("/api/auth/register", payload);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    private sealed record RegisterResponseDto(string Token);
}
