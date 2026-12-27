using System.IdentityModel.Tokens.Jwt;
using NutriTrack.Infrastructure.Security;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Security;

public class JwtTokenServiceTests
{
    private static JwtTokenService CreateService(TimeSpan? expiry = null)
        => new("this-is-a-test-signing-secret-at-least-32-bytes-long", expiry ?? TimeSpan.FromHours(1));

    [Fact]
    public void IssueToken_ReturnsTokenContainingUserAccountIdAsSubjectClaim()
    {
        var service = CreateService();
        var userAccountId = Guid.NewGuid();

        var token = service.IssueToken(userAccountId);
        var decoded = new JwtSecurityTokenHandler().ReadJwtToken(token);

        Assert.Equal(userAccountId.ToString(), decoded.Subject);
    }

    [Fact]
    public void IssueToken_SetsExpiryInTheFuture()
    {
        var service = CreateService(TimeSpan.FromMinutes(30));
        var token = service.IssueToken(Guid.NewGuid());
        var decoded = new JwtSecurityTokenHandler().ReadJwtToken(token);

        Assert.True(decoded.ValidTo > DateTime.UtcNow);
        Assert.True(decoded.ValidTo <= DateTime.UtcNow.AddMinutes(31));
    }
}
