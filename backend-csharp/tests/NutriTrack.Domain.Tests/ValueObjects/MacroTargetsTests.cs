using NutriTrack.Domain.ValueObjects;
using Xunit;

namespace NutriTrack.Domain.Tests.ValueObjects;

public class MacroTargetsTests
{
    [Fact]
    public void Zero_ReturnsAllZeroValues()
    {
        var zero = MacroTargets.Zero;

        Assert.Equal(0, zero.Calories);
        Assert.Equal(0, zero.ProteinGrams);
        Assert.Equal(0, zero.CarbsGrams);
        Assert.Equal(0, zero.FatGrams);
    }

    [Fact]
    public void RecordEquality_ComparesByValue()
    {
        var a = new MacroTargets(2000, 150, 200, 60);
        var b = new MacroTargets(2000, 150, 200, 60);

        Assert.Equal(a, b);
    }
}
