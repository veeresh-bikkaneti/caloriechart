using NutriTrack.Domain.LlmGateway;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.LlmGateway;

public class PlanPromptBuilderTests
{
    private static List<RecipeCandidate> SampleCandidates() =>
    [
        new(Guid.Parse("11111111-1111-1111-1111-111111111111"), "Chicken Bowl", 500, 40, 50, 15, new List<string>())
    ];

    [Fact]
    public void BuildPrompt_IncludesCandidateIdsAndProfileSummary()
    {
        var prompt = PlanPromptBuilder.BuildPrompt("goal: cut", "liked chicken last week", SampleCandidates());

        Assert.Contains("11111111-1111-1111-1111-111111111111", prompt);
        Assert.Contains("goal: cut", prompt);
    }

    [Fact]
    public void ParsePlanDraft_ParsesCleanJsonResponse()
    {
        var raw = """
        {"days":[{"date":"2026-07-06","meals":[{"mealType":"Lunch","recipeId":"11111111-1111-1111-1111-111111111111"}]}],"rationale":"Matches your macro targets."}
        """;

        var draft = PlanPromptBuilder.ParsePlanDraft(raw);

        Assert.Equal(MealType.Lunch, draft.Days[0].Meals[0].MealType);
        Assert.Equal(Guid.Parse("11111111-1111-1111-1111-111111111111"), draft.Days[0].Meals[0].RecipeId);
        Assert.Equal("Matches your macro targets.", draft.Rationale);
    }

    [Fact]
    public void ParsePlanDraft_ParsesResponseWrappedInMarkdownCodeFence()
    {
        var raw = "```json\n{\"days\":[],\"rationale\":\"No meals fit this week.\"}\n```";

        var draft = PlanPromptBuilder.ParsePlanDraft(raw);

        Assert.Empty(draft.Days);
        Assert.Equal("No meals fit this week.", draft.Rationale);
    }

    [Fact]
    public void ParsePlanDraft_ThrowsWhenResponseIsNotValidJson()
    {
        var exception = Assert.Throws<FormatException>(() => PlanPromptBuilder.ParsePlanDraft("not json at all"));
        Assert.Contains("not valid JSON", exception.Message);
    }

    [Fact]
    public void ParsePlanDraft_ThrowsWhenRequiredFieldsAreMissing()
    {
        var exception = Assert.Throws<FormatException>(() => PlanPromptBuilder.ParsePlanDraft("{\"foo\":\"bar\"}"));
        Assert.Contains("missing required", exception.Message);
    }

    [Fact]
    public void ParsePlanDraft_ThrowsWhenDayIsMissingMeals()
    {
        var raw = """
        {"days":[{"date":"2026-07-06"}],"rationale":"Matches your macro targets."}
        """;

        var exception = Assert.Throws<FormatException>(() => PlanPromptBuilder.ParsePlanDraft(raw));
        Assert.Contains("missing required", exception.Message);
    }

    [Fact]
    public void ParsePlanDraft_ThrowsWhenDayIsMissingDate()
    {
        var raw = """
        {"days":[{"meals":[{"mealType":"Lunch","recipeId":"11111111-1111-1111-1111-111111111111"}]}],"rationale":"Matches your macro targets."}
        """;

        var exception = Assert.Throws<FormatException>(() => PlanPromptBuilder.ParsePlanDraft(raw));
        Assert.Contains("missing required", exception.Message);
    }

    [Fact]
    public void ParsePlanDraft_ThrowsWhenMealIsMissingRecipeId()
    {
        var raw = """
        {"days":[{"date":"2026-07-06","meals":[{"mealType":"Lunch"}]}],"rationale":"Matches your macro targets."}
        """;

        var exception = Assert.Throws<FormatException>(() => PlanPromptBuilder.ParsePlanDraft(raw));
        Assert.Contains("missing required", exception.Message);
    }

    [Fact]
    public void ParsePlanDraft_ThrowsWhenRecipeIdIsMalformed()
    {
        var raw = """
        {"days":[{"date":"2026-07-06","meals":[{"mealType":"Lunch","recipeId":"not-a-guid"}]}],"rationale":"Matches your macro targets."}
        """;

        var exception = Assert.Throws<FormatException>(() => PlanPromptBuilder.ParsePlanDraft(raw));
        Assert.Contains("missing required", exception.Message);
    }
}
