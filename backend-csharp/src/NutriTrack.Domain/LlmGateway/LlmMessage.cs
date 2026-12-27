namespace NutriTrack.Domain.LlmGateway;

public enum LlmRole
{
    System,
    User,
    Assistant
}

public sealed record LlmMessage(LlmRole Role, string Content);
