using MediatR;
using NutriTrack.Domain.Entities;
using NutriTrack.Domain.Persistence;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.Security;

namespace NutriTrack.Application.Identity.Commands;

public sealed class RegisterUserCommandHandler : IRequestHandler<RegisterUserCommand, string>
{
    private readonly IUserAccountRepository _accountRepository;
    private readonly IUserProfileRepository _profileRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _tokenService;
    private readonly IUnitOfWork _unitOfWork;

    public RegisterUserCommandHandler(
        IUserAccountRepository accountRepository,
        IUserProfileRepository profileRepository,
        IPasswordHasher passwordHasher,
        IJwtTokenService tokenService,
        IUnitOfWork unitOfWork)
    {
        _accountRepository = accountRepository;
        _profileRepository = profileRepository;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
        _unitOfWork = unitOfWork;
    }

    public Task<string> Handle(RegisterUserCommand request, CancellationToken cancellationToken)
    {
        return _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var existing = await _accountRepository.GetByEmailAsync(request.Email, ct);
            if (existing is not null)
            {
                throw new InvalidOperationException($"An account already exists for email {request.Email}");
            }

            var passwordHash = _passwordHasher.Hash(request.Password);
            var account = UserAccount.Create(request.Email, passwordHash);
            await _accountRepository.AddAsync(account, ct);

            var profile = UserProfile.Create(account.Id, request.Email, request.Goals, request.DietProtocol, request.TrackingDimensions);
            await _profileRepository.AddAsync(profile, ct);

            return _tokenService.IssueToken(account.Id);
        }, cancellationToken);
    }
}
