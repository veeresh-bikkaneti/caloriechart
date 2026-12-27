using MediatR;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.ValueObjects;

namespace NutriTrack.Application.Identity.Commands;

public sealed record RegisterUserCommand(
    string Email,
    string Password,
    UserGoals Goals,
    DietProtocolType DietProtocol,
    TrackingDimension TrackingDimensions) : IRequest<string>;
