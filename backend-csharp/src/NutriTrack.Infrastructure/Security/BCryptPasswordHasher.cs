using NutriTrack.Domain.Security;

namespace NutriTrack.Infrastructure.Security;

public sealed class BCryptPasswordHasher : IPasswordHasher
{
    private const int WorkFactor = 12;

    public string Hash(string plaintextPassword)
        => BCrypt.Net.BCrypt.EnhancedHashPassword(plaintextPassword, workFactor: WorkFactor);

    public bool Verify(string plaintextPassword, string hash)
        => BCrypt.Net.BCrypt.EnhancedVerify(plaintextPassword, hash);
}
