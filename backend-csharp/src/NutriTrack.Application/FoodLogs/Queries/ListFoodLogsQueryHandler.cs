using MediatR;
using NutriTrack.Domain.Repositories;

namespace NutriTrack.Application.FoodLogs.Queries;

public sealed class ListFoodLogsQueryHandler : IRequestHandler<ListFoodLogsQuery, IReadOnlyList<FoodLogSummary>>
{
    private readonly IFoodLogRepository _foodLogRepository;

    public ListFoodLogsQueryHandler(IFoodLogRepository foodLogRepository)
    {
        _foodLogRepository = foodLogRepository;
    }

    public async Task<IReadOnlyList<FoodLogSummary>> Handle(ListFoodLogsQuery request, CancellationToken cancellationToken)
    {
        var foodLogs = await _foodLogRepository.ListByUserAccountIdAsync(request.UserAccountId, cancellationToken);
        return foodLogs
            .Select(f => new FoodLogSummary(f.Id, f.Description, f.Calories, f.LoggedAtUtc))
            .ToList();
    }
}
