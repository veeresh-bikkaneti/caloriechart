using MediatR;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;

namespace NutriTrack.Application.FoodLogs.Commands;

public sealed class LogFoodCommandHandler : IRequestHandler<LogFoodCommand, Guid>
{
    private readonly IFoodLogRepository _foodLogRepository;

    public LogFoodCommandHandler(IFoodLogRepository foodLogRepository)
    {
        _foodLogRepository = foodLogRepository;
    }

    public async Task<Guid> Handle(LogFoodCommand request, CancellationToken cancellationToken)
    {
        var foodLog = FoodLog.Create(request.UserAccountId, request.Description, request.Calories, DateTimeOffset.UtcNow);
        await _foodLogRepository.AddAsync(foodLog, cancellationToken);
        return foodLog.Id;
    }
}
