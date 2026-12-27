using System.Text.Json;
using System.Text.Json.Serialization;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Domain.LlmGateway;

public static class PlanPromptBuilder
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter() }
    };

    public static string BuildPrompt(
        string profileSummary,
        string memorySummary,
        IReadOnlyList<RecipeCandidate> candidates)
    {
        var candidatesJson = JsonSerializer.Serialize(candidates);

        return string.Join('\n',
        [
            "You are a nutrition coach planning next week's meals.",
            "",
            "User profile:",
            profileSummary,
            "",
            "What we know from past weeks:",
            memorySummary,
            "",
            "Candidate recipes (JSON):",
            candidatesJson,
            "",
            "Return ONLY a JSON object matching this shape, no prose, no markdown fences:",
            """{"days":[{"date":"YYYY-MM-DD","meals":[{"mealType":"Breakfast|Lunch|Dinner|Snack","recipeId":"<id from candidates>"}]}],"rationale":"<2-3 sentences>"}"""
        ]);
    }

    public static PlanDraft ParsePlanDraft(string raw)
    {
        var cleaned = raw.Trim();
        if (cleaned.StartsWith("```"))
        {
            var firstNewline = cleaned.IndexOf('\n');
            cleaned = firstNewline >= 0 ? cleaned[(firstNewline + 1)..] : cleaned;
            cleaned = cleaned.TrimEnd().TrimEnd('`').Trim();
        }

        RawPlanDraft? parsed;
        try
        {
            parsed = JsonSerializer.Deserialize<RawPlanDraft>(cleaned, JsonOptions);
        }
        catch (JsonException ex)
        {
            throw new FormatException($"LLM plan response was not valid JSON: {ex.Message}", ex);
        }

        if (parsed is null || parsed.Days is null || parsed.Rationale is null)
        {
            throw new FormatException("LLM plan response missing required \"days\" or \"rationale\" fields");
        }

        List<PlanDay> days;
        try
        {
            days = parsed.Days
                .Select(d => new PlanDay(
                    DateOnly.Parse(d.Date!),
                    d.Meals!.Select(m => new PlanMeal(m.MealType, Guid.Parse(m.RecipeId!))).ToList()))
                .ToList();
        }
        catch (Exception ex) when (ex is ArgumentNullException or FormatException)
        {
            throw new FormatException(
                $"LLM plan response missing required or invalid nested \"days\" fields: {ex.Message}", ex);
        }

        return new PlanDraft(days, parsed.Rationale);
    }

    private sealed class RawPlanDraft
    {
        public List<RawPlanDay>? Days { get; set; }
        public string? Rationale { get; set; }
    }

    private sealed class RawPlanDay
    {
        public string? Date { get; set; }
        public List<RawPlanMeal>? Meals { get; set; }
    }

    private sealed class RawPlanMeal
    {
        public MealType MealType { get; set; }
        public string? RecipeId { get; set; }
    }
}
