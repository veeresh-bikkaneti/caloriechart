using NutriTrack.Domain.LlmGateway;

namespace NutriTrack.Infrastructure.LlmProviders;

/// <summary>
/// Builds an ILLMProvider from an explicit, already-resolved provider/key/model.
/// Per-user resolution (forUser(userId): looking up which provider/mode/key a
/// user has configured) is Subsystem 2's job, once persistence exists.
/// </summary>
public static class LlmProviderFactory
{
    public static ILLMProvider Create(HttpClient httpClient, LlmProviderType providerType, string apiKey, string model)
    {
        return providerType switch
        {
            LlmProviderType.Anthropic => new AnthropicLlmProvider(httpClient, apiKey, model),
            LlmProviderType.OpenAi => new OpenAiLlmProvider(httpClient, apiKey, model),
            LlmProviderType.Gemini => new GeminiLlmProvider(httpClient, apiKey, model),
            _ => throw new ArgumentOutOfRangeException(nameof(providerType), providerType, "Unknown LLM provider type")
        };
    }
}
