using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using NutriTrack.Domain.Security;

namespace NutriTrack.Infrastructure.Security;

public sealed class JwtTokenService : IJwtTokenService
{
    private readonly SymmetricSecurityKey _signingKey;
    private readonly TimeSpan _expiry;

    public JwtTokenService(string signingSecret, TimeSpan expiry)
    {
        _signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingSecret));
        _expiry = expiry;
    }

    public string IssueToken(Guid userAccountId)
    {
        var credentials = new SigningCredentials(_signingKey, SecurityAlgorithms.HmacSha256);
        var claims = new[] { new Claim(JwtRegisteredClaimNames.Sub, userAccountId.ToString()) };

        var token = new JwtSecurityToken(
            claims: claims,
            expires: DateTime.UtcNow.Add(_expiry),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
