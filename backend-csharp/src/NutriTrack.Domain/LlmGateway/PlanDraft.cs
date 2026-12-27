namespace NutriTrack.Domain.LlmGateway;

public enum MealType
{
    Breakfast,
    Lunch,
    Dinner,
    Snack
}

public sealed record PlanMeal(MealType MealType, Guid RecipeId);

public sealed record PlanDay(DateOnly Date, IReadOnlyList<PlanMeal> Meals);

public sealed record PlanDraft(IReadOnlyList<PlanDay> Days, string Rationale);
