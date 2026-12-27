using System.Net;
using System.Text;
using System.Text.Json;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Infrastructure.LlmProviders;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.LlmProviders;

public class GeminiLlmProviderTests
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
    public async Task ChatAsync_ReturnsTextFromFirstCandidate()
    {
        var response = JsonResponse(new
        {
            candidates = new[]
            {
                new { content = new { parts = new[] { new { text = "hello from gemini" } } } }
            }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new GeminiLlmProvider(new HttpClient(handler), "fake-api-key", "gemini-2.5-pro");

        var result = await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        Assert.Equal("hello from gemini", result);
    }

    [Fact]
    public async Task ChatAsync_SendsApiKeyAsHeaderAndModelInUrl()
    {
        HttpRequestMessage? capturedRequest = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new
            {
                candidates = new[] { new { content = new { parts = new[] { new { text = "ok" } } } } }
            }),
            req => capturedRequest = req);
        var provider = new GeminiLlmProvider(new HttpClient(handler), "fake-api-key", "gemini-2.5-pro");

        await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        var url = capturedRequest!.RequestUri!.ToString();
        Assert.Contains("gemini-2.5-pro", url);
        Assert.DoesNotContain("key=", url);
        Assert.DoesNotContain("fake-api-key", url);
        Assert.Equal("fake-api-key", capturedRequest.Headers.GetValues("x-goog-api-key").Single());
    }

    [Fact]
    public async Task GeneratePlanAsync_ParsesPlanDraftFromResponseText()
    {
        var planJson = """{"days":[],"rationale":"No meals fit this week."}""";
        var response = JsonResponse(new
        {
            candidates = new[] { new { content = new { parts = new[] { new { text = planJson } } } } }
        });
        var handler = new FakeHttpMessageHandler(response);
        var provider = new GeminiLlmProvider(new HttpClient(handler), "fake-api-key", "gemini-2.5-pro");

        var draft = await provider.GeneratePlanAsync("goal: cut", "no history", [], CancellationToken.None);

        Assert.Equal("No meals fit this week.", draft.Rationale);
    }

    [Fact]
    public async Task ChatAsync_WithNoSystemMessage_OmitsSystemInstructionFromRequestBody()
    {
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new
            {
                candidates = new[] { new { content = new { parts = new[] { new { text = "ok" } } } } }
            }),
            req => capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
        var provider = new GeminiLlmProvider(new HttpClient(handler), "fake-api-key", "gemini-2.5-pro");

        await provider.ChatAsync([new LlmMessage(LlmRole.User, "hi")], CancellationToken.None);

        using var document = JsonDocument.Parse(capturedBody!);
        Assert.False(document.RootElement.TryGetProperty("systemInstruction", out _));
    }

    [Fact]
    public async Task ChatAsync_WithSystemMessage_IncludesSystemInstructionInRequestBody()
    {
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new
            {
                candidates = new[] { new { content = new { parts = new[] { new { text = "ok" } } } } }
            }),
            req => capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
        var provider = new GeminiLlmProvider(new HttpClient(handler), "fake-api-key", "gemini-2.5-pro");

        await provider.ChatAsync(
            [
                new LlmMessage(LlmRole.System, "You are a helpful assistant."),
                new LlmMessage(LlmRole.User, "hi")
            ],
            CancellationToken.None);

        using var document = JsonDocument.Parse(capturedBody!);
        Assert.True(document.RootElement.TryGetProperty("systemInstruction", out var systemInstruction));

        var parts = systemInstruction.GetProperty("parts");
        Assert.True(parts.GetArrayLength() > 0);
        var text = parts[0].GetProperty("text").GetString();
        Assert.Equal("You are a helpful assistant.", text);
    }

    [Fact]
    public async Task ChatAsync_WithMultipleSystemMessages_JoinsThemInSystemInstructionAndExcludesFromContents()
    {
        string? capturedBody = null;
        var handler = new FakeHttpMessageHandler(
            JsonResponse(new
            {
                candidates = new[] { new { content = new { parts = new[] { new { text = "ok" } } } } }
            }),
            req => capturedBody = req.Content!.ReadAsStringAsync().GetAwaiter().GetResult());
        var provider = new GeminiLlmProvider(new HttpClient(handler), "fake-api-key", "gemini-2.5-pro");

        await provider.ChatAsync(
            [
                new LlmMessage(LlmRole.System, "You are helpful."),
                new LlmMessage(LlmRole.System, "Be concise."),
                new LlmMessage(LlmRole.User, "hi")
            ],
            CancellationToken.None);

        using var document = JsonDocument.Parse(capturedBody!);
        Assert.True(document.RootElement.TryGetProperty("systemInstruction", out var systemInstruction));

        var parts = systemInstruction.GetProperty("parts");
        var text = parts[0].GetProperty("text").GetString();
        Assert.Equal("You are helpful.\n\nBe concise.", text);

        var contents = document.RootElement.GetProperty("contents");
        Assert.Equal(1, contents.GetArrayLength());
    }
}
