using NutriTrack.Domain.LlmGateway;
using NutriTrack.Infrastructure.LlmProviders;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.LlmProviders;

public class LlmProviderFactoryTests
{
    [Fact]
    public void Create_WithAnthropic_ReturnsAnthropicLlmProvider()
    {
        var provider = LlmProviderFactory.Create(new HttpClient(), LlmProviderType.Anthropic, "key", "claude-sonnet-5");

        Assert.IsType<AnthropicLlmProvider>(provider);
    }

    [Fact]
    public void Create_WithOpenAi_ReturnsOpenAiLlmProvider()
    {
        var provider = LlmProviderFactory.Create(new HttpClient(), LlmProviderType.OpenAi, "key", "gpt-5");

        Assert.IsType<OpenAiLlmProvider>(provider);
    }

    [Fact]
    public void Create_WithGemini_ReturnsGeminiLlmProvider()
    {
        var provider = LlmProviderFactory.Create(new HttpClient(), LlmProviderType.Gemini, "key", "gemini-2.5-pro");

        Assert.IsType<GeminiLlmProvider>(provider);
    }
}
