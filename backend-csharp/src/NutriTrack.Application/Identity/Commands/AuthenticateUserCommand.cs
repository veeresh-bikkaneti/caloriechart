using MediatR;

namespace NutriTrack.Application.Identity.Commands;

public sealed record AuthenticateUserCommand(string Email, string Password) : IRequest<string>;
