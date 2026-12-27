namespace NutriTrack.Domain.Entities;

public sealed class UserAccount
{
    public Guid Id { get; }
    public string Email { get; private set; }
    public string PasswordHash { get; private set; }
    public DateTimeOffset CreatedAtUtc { get; }
    public DateTimeOffset? LastLoginAtUtc { get; private set; }

    private UserAccount(
        Guid id,
        string email,
        string passwordHash,
        DateTimeOffset createdAtUtc,
        DateTimeOffset? lastLoginAtUtc)
    {
        Id = id;
        Email = email;
        PasswordHash = passwordHash;
        CreatedAtUtc = createdAtUtc;
        LastLoginAtUtc = lastLoginAtUtc;
    }

    public static UserAccount Create(string email, string passwordHash)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            throw new ArgumentException("Email is required", nameof(email));
        }

        if (string.IsNullOrWhiteSpace(passwordHash))
        {
            throw new ArgumentException("Password hash is required", nameof(passwordHash));
        }

        return new UserAccount(Guid.NewGuid(), email, passwordHash, DateTimeOffset.UtcNow, lastLoginAtUtc: null);
    }

    public void RecordLogin(DateTimeOffset atUtc)
    {
        LastLoginAtUtc = atUtc;
    }
}
