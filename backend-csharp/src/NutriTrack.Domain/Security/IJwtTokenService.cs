namespace NutriTrack.Domain.Security;

public interface IJwtTokenService
{
    string IssueToken(Guid userAccountId);
}
