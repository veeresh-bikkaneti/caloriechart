using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.DietProtocols;

public class MacroOnlyProtocolTests
{
    [Fact]
    public void ComputeTargets_ForCutGoal_Returns20PercentDeficit()
    {
        var protocol = new MacroOnlyProtocol();
        var goals = new UserGoals(TargetWeightKg: 70, CurrentWeightKg: 80, Direction: GoalDirection.Cut);

        var targets = protocol.ComputeTargets(goals);

        Assert.Equal(1536, targets.Calories);
        Assert.Equal(115, targets.ProteinGrams);
        Assert.Equal(153, targets.CarbsGrams);
        Assert.Equal(51, targets.FatGrams);
    }

    [Fact]
    public void ComputeTargets_ForMaintainGoal_ReturnsMaintenanceCalories()
    {
        var protocol = new MacroOnlyProtocol();
        var goals = new UserGoals(TargetWeightKg: 80, CurrentWeightKg: 80, Direction: GoalDirection.Maintain);

        var targets = protocol.ComputeTargets(goals);

        Assert.Equal(1920, targets.Calories);
    }

    [Fact]
    public void FilterCandidates_ReturnsAllCandidatesUnchanged()
    {
        var protocol = new MacroOnlyProtocol();
        var candidates = new List<RecipeCandidate>
        {
            new(Guid.NewGuid(), "Chicken Bowl", 500, 40, 50, 15, new List<string>())
        };

        var result = protocol.FilterCandidates(candidates);

        Assert.Equal(candidates, result);
    }

    [Fact]
    public void Name_IsMacroOnly()
    {
        var protocol = new MacroOnlyProtocol();

        Assert.Equal("MacroOnly", protocol.Name);
    }
}
