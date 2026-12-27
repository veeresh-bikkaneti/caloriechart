using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Infrastructure.LlmProviders;

/// <summary>
/// Calls the Gemini generateContent API
/// (https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent)
/// directly via HttpClient — there is no official first-party lightweight
/// Gemini .NET SDK to depend on instead.
/// </summary>
public sealed class GeminiLlmProvider(HttpClient httpClient, string apiKey, string model) : ILLMProvider
{
    private static readonly JsonSerializerOptions RequestSerializerOptions = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public async Task<string> ChatAsync(IReadOnlyList<LlmMessage> messages, CancellationToken cancellationToken)
    {
        var systemMessages = messages.Where(m => m.Role == LlmRole.System).Select(m => m.Content).ToList();
        var systemMessage = systemMessages.Count > 0 ? string.Join("\n\n", systemMessages) : null;
        var contents = messages
            .Where(m => m.Role != LlmRole.System)
            .Select(m => new
            {
                role = m.Role == LlmRole.User ? "user" : "model",
                parts = new[] { new { text = m.Content } }
            })
            .ToList();

        var requestBody = new
        {
            contents,
            systemInstruction = systemMessage is null
                ? null
                : new { parts = new[] { new { text = systemMessage } } }
        };

        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = JsonContent.Create(requestBody, options: RequestSerializerOptions)
        };
        request.Headers.Add("x-goog-api-key", apiKey);

        using var response = await httpClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var payload = await response.Content.ReadFromJsonAsync<GeminiResponse>(cancellationToken: cancellationToken);
        var text = payload?.Candidates?.FirstOrDefault()?.Content?.Parts?.FirstOrDefault()?.Text;
        if (string.IsNullOrEmpty(text))
        {
            throw new InvalidOperationException("Gemini response contained no text content");
        }

        return text;
    }

    public async Task<PlanDraft> GeneratePlanAsync(
        string profileSummary,
        string memorySummary,
        IReadOnlyList<RecipeCandidate> candidates,
        CancellationToken cancellationToken)
    {
        var prompt = PlanPromptBuilder.BuildPrompt(profileSummary, memorySummary, candidates);
        var raw = await ChatAsync([new LlmMessage(LlmRole.User, prompt)], cancellationToken);
        return PlanPromptBuilder.ParsePlanDraft(raw);
    }

    private sealed class GeminiResponse
    {
        [JsonPropertyName("candidates")]
        public List<GeminiCandidate>? Candidates { get; set; }
    }

    private sealed class GeminiCandidate
    {
        [JsonPropertyName("content")]
        public GeminiContent? Content { get; set; }
    }

    private sealed class GeminiContent
    {
        [JsonPropertyName("parts")]
        public List<GeminiPart>? Parts { get; set; }
    }

    private sealed class GeminiPart
    {
        [JsonPropertyName("text")]
        public string? Text { get; set; }
    }
}
