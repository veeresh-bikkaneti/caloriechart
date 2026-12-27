using System.Net;
using System.Text;
using System.Text.Json;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Infrastructure.LlmProviders;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.LlmProviders;

public class AnthropicLlmProviderTests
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
    public async Task ChatAsync_ReturnsTextContentFromResponse()
    {
        var response = JsonResponse(new
        {
            content = new[] { new { type = "text", text = "hello from claude" } },
            usage = new { input_tokens = 10, output_tokens = 4 }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        var result = await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        Assert.Equal("hello from claude", result);
    }

    [Fact]
    public async Task ChatAsync_SendsApiKeyAndModelInRequest()
    {
        HttpRequestMessage? capturedRequest = null;
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new { content = new[] { new { type = "text", text = "ok" } } }),
            req =>
            {
                capturedRequest = req;
                capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult();
            });
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        Assert.Equal("fake-api-key", capturedRequest!.Headers.GetValues("x-api-key").Single());
        Assert.Contains("claude-sonnet-5", capturedBody);
    }

    [Fact]
    public async Task GeneratePlanAsync_ParsesPlanDraftFromResponseText()
    {
        var planJson = """{"days":[],"rationale":"No meals fit this week."}""";
        var response = JsonResponse(new
        {
            content = new[] { new { type = "text", text = planJson } }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        var draft = await provider.GeneratePlanAsync("goal: cut", "no history", [], CancellationToken.None);

        Assert.Equal("No meals fit this week.", draft.Rationale);
    }

    [Fact]
    public async Task ChatAsync_WithNoSystemMessage_OmitsSystemPropertyFromRequestBody()
    {
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new { content = new[] { new { type = "text", text = "ok" } } }),
            req => capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        using var document = JsonDocument.Parse(capturedBody!);
        Assert.False(document.RootElement.TryGetProperty("system", out _));
    }

    [Fact]
    public async Task ChatAsync_WithSystemMessage_IncludesSystemPropertyAndExcludesItFromMessages()
    {
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new { content = new[] { new { type = "text", text = "ok" } } }),
            req => capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        await provider.ChatAsync(
            [
                new LlmMessage(LlmRole.System, "You are a helpful assistant."),
                new LlmMessage(LlmRole.User, "hi")
            ],
            CancellationToken.None);

        using var document = JsonDocument.Parse(capturedBody!);
        Assert.True(document.RootElement.TryGetProperty("system", out var systemProperty));
        Assert.Equal("You are a helpful assistant.", systemProperty.GetString());

        var messagesArray = document.RootElement.GetProperty("messages");
        Assert.Equal(1, messagesArray.GetArrayLength());
        Assert.Equal("hi", messagesArray[0].GetProperty("content").GetString());
    }

    [Fact]
    public async Task ChatAsync_WithMultipleSystemMessages_JoinsThemInSystemPropertyAndExcludesFromMessages()
    {
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new { content = new[] { new { type = "text", text = "ok" } } }),
            req => capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        await provider.ChatAsync(
            [
                new LlmMessage(LlmRole.System, "You are helpful."),
                new LlmMessage(LlmRole.System, "Be concise."),
                new LlmMessage(LlmRole.User, "hi")
            ],
            CancellationToken.None);

        using var document = JsonDocument.Parse(capturedBody!);
        Assert.True(document.RootElement.TryGetProperty("system", out var systemProperty));
        Assert.Equal("You are helpful.\n\nBe concise.", systemProperty.GetString());

        var messagesArray = document.RootElement.GetProperty("messages");
        Assert.Equal(1, messagesArray.GetArrayLength());
        Assert.Equal("hi", messagesArray[0].GetProperty("content").GetString());
    }

    [Fact]
    public async Task ChatAsync_WithEmptyTextContent_ThrowsInvalidOperationException()
    {
        var response = JsonResponse(new
        {
            content = new[] { new { type = "text", text = "" } }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new AnthropicLlmProvider(new HttpClient(handler), "fake-api-key", "claude-sonnet-5");

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None));
    }
}
