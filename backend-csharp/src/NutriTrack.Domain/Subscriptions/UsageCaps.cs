namespace NutriTrack.Domain.Subscriptions;

/// <summary>
/// Configuration-supplied Free-tier limits. Actual numbers (N logs/day,
/// N AI calls/week) are an open product decision — see groomed-requirements-v2.md
/// and the "Demand validation assignment" note in PROJECT-STATUS.md — so
/// they are passed in, never hardcoded here.
/// </summary>
public sealed record UsageCaps(int MaxLogsPerDay, int MaxAiCallsPerWeek);
