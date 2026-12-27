using System.Net;
using System.Text;
using System.Text.Json;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Infrastructure.LlmProviders;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.LlmProviders;

public class OpenAiLlmProviderTests
{
    private sealed class FakeHttpMessageHandler(HttpResponseMessage response, Action<HttpRequestMessage>? onRequest = null)
        : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            onRequest?.Invoke(request);
            return Task.FromResult(response);
        }
    }

    private static HttpResponseMessage JsonResponse(object body) => new(HttpStatusCode.OK)
    {
        Content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json")
    };

    [Fact]
    public async Task ChatAsync_ReturnsMessageContentFromResponse()
    {
        var response = JsonResponse(new
        {
            choices = new[] { new { message = new { content = "hello from gpt" } } }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new OpenAiLlmProvider(new HttpClient(handler), "fake-api-key", "gpt-5");

        var result = await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        Assert.Equal("hello from gpt", result);
    }

    [Fact]
    public async Task ChatAsync_SendsBearerTokenAndModelInRequest()
    {
        HttpRequestMessage? capturedRequest = null;
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new { choices = new[] { new { message = new { content = "ok" } } } }),
            req =>
            {
                capturedRequest = req;
                capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult();
            });
        var provider = new OpenAiLlmProvider(new HttpClient(handler), "fake-api-key", "gpt-5");

        await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        Assert.Equal("Bearer fake-api-key", capturedRequest!.Headers.Authorization!.ToString());
        Assert.Contains("gpt-5", capturedBody);
    }

    [Fact]
    public async Task GeneratePlanAsync_ParsesPlanDraftFromResponseContent()
    {
        var planJson = """{"days":[],"rationale":"No meals fit this week."}""";
        var response = JsonResponse(new
        {
            choices = new[] { new { message = new { content = planJson } } }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new OpenAiLlmProvider(new HttpClient(handler), "fake-api-key", "gpt-5");

        var draft = await provider.GeneratePlanAsync("goal: cut", "no history", [], CancellationToken.None);

        Assert.Equal("No meals fit this week.", draft.Rationale);
    }
}
