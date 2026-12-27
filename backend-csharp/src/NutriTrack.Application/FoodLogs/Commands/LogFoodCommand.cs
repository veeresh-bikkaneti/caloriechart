using MediatR;

namespace NutriTrack.Application.FoodLogs.Commands;

public sealed record LogFoodCommand(Guid UserAccountId, string Description, int Calories) : IRequest<Guid>;
