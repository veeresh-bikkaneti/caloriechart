using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Infrastructure.LlmProviders;

/// <summary>
/// Calls the OpenAI Chat Completions API (https://api.openai.com/v1/chat/completions)
/// directly via HttpClient. See the plan's "Deviation from source specs"
/// section for why this doesn't use the official OpenAI .NET SDK.
/// </summary>
public sealed class OpenAiLlmProvider(HttpClient httpClient, string apiKey, string model) : ILLMProvider
{
    private const string Endpoint = "https://api.openai.com/v1/chat/completions";

    public async Task<string> ChatAsync(IReadOnlyList<LlmMessage> messages, CancellationToken cancellationToken)
    {
        var requestBody = new
        {
            model,
            messages = messages.Select(m => new
            {
                role = m.Role switch
                {
                    LlmRole.System => "system",
                    LlmRole.User => "user",
                    _ => "assistant"
                },
                content = m.Content
            })
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(requestBody)
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        using var response = await httpClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var payload = await response.Content.ReadFromJsonAsync<OpenAiResponse>(cancellationToken: cancellationToken);
        var content = payload?.Choices?.FirstOrDefault()?.Message?.Content;
        if (string.IsNullOrEmpty(content))
        {
            throw new InvalidOperationException("OpenAI response contained no message content");
        }

        return content;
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

    private sealed class OpenAiResponse
    {
        [JsonPropertyName("choices")]
        public List<OpenAiChoice>? Choices { get; set; }
    }

    private sealed class OpenAiChoice
    {
        [JsonPropertyName("message")]
        public OpenAiMessage? Message { get; set; }
    }

    private sealed class OpenAiMessage
    {
        [JsonPropertyName("content")]
        public string? Content { get; set; }
    }
}
