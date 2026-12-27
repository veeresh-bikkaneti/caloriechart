namespace NutriTrack.Application.FoodLogs.Queries;

public sealed record FoodLogSummary(Guid Id, string Description, int Calories, DateTimeOffset LoggedAtUtc);
