using MediatR;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Application.UserProfiles.Commands;

public sealed record CreateUserProfileCommand(
    Guid UserAccountId,
    string Email,
    UserGoals Goals,
    DietProtocolType DietProtocol,
    TrackingDimension TrackingDimensions) : IRequest<Guid>;
