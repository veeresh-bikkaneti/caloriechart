using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Xunit;

namespace NutriTrack.Api.Tests;

[Collection("ApiPostgres")]
public class FoodLogEndpointsTests
{
    private readonly PostgresFixture _fixture;

    public FoodLogEndpointsTests(PostgresFixture fixture)
    {
        _fixture = fixture;
    }

    private async Task<string> RegisterAndGetTokenAsync(HttpClient client, string email)
    {
        var response = await client.PostAsJsonAsync("/api/auth/register", new
        {
            email,
            password = "plaintext-password",
            goals = new { targetWeightKg = 70, currentWeightKg = 80, direction = 0 },
            dietProtocol = 0,
            trackingDimensions = 1
        });
        var body = await response.Content.ReadFromJsonAsync<RegisterResponseDto>();
        return body!.Token;
    }

    [Fact]
    public async Task PostThenGetFoodLogs_RoundTripsTheLoggedFood()
    {
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();
        var token = await RegisterAndGetTokenAsync(client, "foodlog-endpoint-ok@example.com");
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        var postResponse = await client.PostAsJsonAsync("/api/food-logs", new { description = "Grilled chicken breast", calories = 250 });
        Assert.Equal(HttpStatusCode.OK, postResponse.StatusCode);

        var getResponse = await client.GetAsync("/api/food-logs");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var foodLogs = await getResponse.Content.ReadFromJsonAsync<List<FoodLogSummaryDto>>();

        var entry = Assert.Single(foodLogs!);
        Assert.Equal("Grilled chicken breast", entry.Description);
        Assert.Equal(250, entry.Calories);
    }

    [Fact]
    public async Task PostFoodLog_WithoutAuthToken_ReturnsUnauthorized()
    {
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/api/food-logs", new { description = "Apple", calories = 95 });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetFoodLogs_WithoutAuthToken_ReturnsUnauthorized()
    {
        await using var factory = new ApiWebApplicationFactory(_fixture.ConnectionString);
        var client = factory.CreateClient();

        var response = await client.GetAsync("/api/food-logs");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private sealed record RegisterResponseDto(string Token);
    private sealed record FoodLogSummaryDto(Guid Id, string Description, int Calories, DateTimeOffset LoggedAtUtc);
}
