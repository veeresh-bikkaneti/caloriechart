namespace NutriTrack.Domain.Entities;

public sealed class FoodLog
{
    public Guid Id { get; }
    public Guid UserAccountId { get; }
    public string Description { get; }
    public int Calories { get; }
    public DateTimeOffset LoggedAtUtc { get; }

    private FoodLog(Guid id, Guid userAccountId, string description, int calories, DateTimeOffset loggedAtUtc)
    {
        Id = id;
        UserAccountId = userAccountId;
        Description = description;
        Calories = calories;
        LoggedAtUtc = loggedAtUtc;
    }

    public static FoodLog Create(Guid userAccountId, string description, int calories, DateTimeOffset loggedAtUtc)
    {
        if (userAccountId == Guid.Empty)
        {
            throw new ArgumentException("UserAccountId is required", nameof(userAccountId));
        }

        if (string.IsNullOrWhiteSpace(description))
        {
            throw new ArgumentException("Description is required", nameof(description));
        }

        if (calories < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(calories), "Calories cannot be negative");
        }

        return new FoodLog(Guid.NewGuid(), userAccountId, description, calories, loggedAtUtc);
    }
}
