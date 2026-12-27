using MediatR;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.Security;

namespace NutriTrack.Application.Identity.Commands;

public sealed class AuthenticateUserCommandHandler : IRequestHandler<AuthenticateUserCommand, string>
{
    private readonly IUserAccountRepository _accountRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenService _tokenService;

    public AuthenticateUserCommandHandler(
        IUserAccountRepository accountRepository,
        IPasswordHasher passwordHasher,
        IJwtTokenService tokenService)
    {
        _accountRepository = accountRepository;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
    }

    public async Task<string> Handle(AuthenticateUserCommand request, CancellationToken cancellationToken)
    {
        var account = await _accountRepository.GetByEmailAsync(request.Email, cancellationToken);

        // Same error for "no such account" and "wrong password" — do not let a
        // caller distinguish the two and enumerate registered emails.
        if (account is null || !_passwordHasher.Verify(request.Password, account.PasswordHash))
        {
            throw new InvalidOperationException("Invalid email or password");
        }

        account.RecordLogin(DateTimeOffset.UtcNow);
        await _accountRepository.UpdateAsync(account, cancellationToken);

        return _tokenService.IssueToken(account.Id);
    }
}
