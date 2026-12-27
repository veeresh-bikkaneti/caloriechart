using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using NutriTrack.Domain.LlmGateway;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Infrastructure.LlmProviders;

/// <summary>
/// Calls the Anthropic Messages API (https://api.anthropic.com/v1/messages)
/// directly via HttpClient. See the plan's "Deviation from source specs"
/// section for why this doesn't use the official Anthropic .NET SDK.
/// </summary>
public sealed class AnthropicLlmProvider(HttpClient httpClient, string apiKey, string model) : ILLMProvider
{
    private const string Endpoint = "https://api.anthropic.com/v1/messages";
    private const int MaxTokens = 4096;

    private static readonly JsonSerializerOptions RequestSerializerOptions = new()
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public async Task<string> ChatAsync(IReadOnlyList<LlmMessage> messages, CancellationToken cancellationToken)
    {
        var systemMessages = messages.Where(m => m.Role == LlmRole.System).Select(m => m.Content).ToList();
        var systemMessage = systemMessages.Count > 0 ? string.Join("\n\n", systemMessages) : null;
        var conversation = messages
            .Where(m => m.Role != LlmRole.System)
            .Select(m => new { role = m.Role == LlmRole.User ? "user" : "assistant", content = m.Content })
            .ToList();

        var requestBody = new
        {
            model,
            max_tokens = MaxTokens,
            system = systemMessage,
            messages = conversation
        };

        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(requestBody, options: RequestSerializerOptions)
        };
        request.Headers.Add("x-api-key", apiKey);
        request.Headers.Add("anthropic-version", "2023-06-01");
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        using var response = await httpClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();

        var payload = await response.Content.ReadFromJsonAsync<AnthropicResponse>(cancellationToken: cancellationToken);
        var textBlock = payload?.Content?.FirstOrDefault(b => b.Type == "text");
        if (textBlock is null || string.IsNullOrEmpty(textBlock.Text))
        {
            throw new InvalidOperationException("Anthropic response contained no text content");
        }

        return textBlock.Text;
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

    private sealed class AnthropicResponse
    {
        [JsonPropertyName("content")]
        public List<AnthropicContentBlock>? Content { get; set; }
    }

    private sealed class AnthropicContentBlock
    {
        [JsonPropertyName("type")]
        public string? Type { get; set; }

        [JsonPropertyName("text")]
        public string? Text { get; set; }
    }
}
