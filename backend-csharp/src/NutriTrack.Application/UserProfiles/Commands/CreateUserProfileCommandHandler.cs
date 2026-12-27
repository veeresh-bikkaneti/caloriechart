using MediatR;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Repositories;

namespace NutriTrack.Application.UserProfiles.Commands;

public sealed class CreateUserProfileCommandHandler : IRequestHandler<CreateUserProfileCommand, Guid>
{
    private readonly IUserProfileRepository _repository;

    public CreateUserProfileCommandHandler(IUserProfileRepository repository)
    {
        _repository = repository;
    }

    public async Task<Guid> Handle(CreateUserProfileCommand request, CancellationToken cancellationToken)
    {
        var existing = await _repository.GetByEmailAsync(request.Email, cancellationToken);
        if (existing is not null)
        {
            throw new InvalidOperationException($"A user profile already exists for email {request.Email}");
        }

        var profile = UserProfile.Create(request.UserAccountId, request.Email, request.Goals, request.DietProtocol, request.TrackingDimensions);
        await _repository.AddAsync(profile, cancellationToken);

        return profile.Id;
    }
}
