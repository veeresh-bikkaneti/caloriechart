using NutriTrack.Domain.LlmGateway;
using Xunit;

namespace NutriTrack.Domain.Tests.LlmGateway;

public class AiCallPolicyTests
{
    private readonly AiCallPolicy _policy = new();

    [Fact]
    public void ShouldCallLlm_WhenContentUnchanged_ReturnsFalse()
    {
        Assert.False(_policy.ShouldCallLlm(contentChangedSinceLastCall: false, ruleBasedPathSufficient: false));
    }

    [Fact]
    public void ShouldCallLlm_WhenContentChangedButRuleBasedPathSufficient_ReturnsFalse()
    {
        Assert.False(_policy.ShouldCallLlm(contentChangedSinceLastCall: true, ruleBasedPathSufficient: true));
    }

    [Fact]
    public void ShouldCallLlm_WhenContentChangedAndNoRuleBasedPath_ReturnsTrue()
    {
        Assert.True(_policy.ShouldCallLlm(contentChangedSinceLastCall: true, ruleBasedPathSufficient: false));
    }

    [Fact]
    public void ShouldCallLlm_WhenContentUnchangedAndRuleBasedPathSufficient_ReturnsFalse()
    {
        Assert.False(_policy.ShouldCallLlm(contentChangedSinceLastCall: false, ruleBasedPathSufficient: true));
    }
}
