using MediatR;

namespace NutriTrack.Application.FoodLogs.Queries;

public sealed record ListFoodLogsQuery(Guid UserAccountId) : IRequest<IReadOnlyList<FoodLogSummary>>;
