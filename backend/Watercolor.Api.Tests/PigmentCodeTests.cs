using Watercolor.Api.Pigments;

namespace Watercolor.Api.Tests;

public class PigmentCodeTests
{
    [Theory]
    [InlineData("PR254")]
    [InlineData("PB15:3")]
    [InlineData("PBk7")]
    [InlineData("PBr25")]
    [InlineData("PW6:1")]
    [InlineData("BV10")]
    [InlineData("NR9")]
    public void Accepts_colour_index_codes(string code) => Assert.True(PigmentCode.IsValid(code));

    [Theory]
    [InlineData("R122")]
    [InlineData("PR")]
    [InlineData("PX12")]
    [InlineData("pr254")]
    [InlineData("PR 254")]
    [InlineData("PB15:33")]
    [InlineData("")]
    public void Rejects_anything_else(string code) => Assert.False(PigmentCode.IsValid(code));

    [Theory]
    [InlineData("PR254", "pr254")]
    [InlineData("PB15:3", "pb15-3")]
    [InlineData("PBk7", "pbk7")]
    public void Slug_is_lowercase_with_a_dash_instead_of_a_colon(string code, string slug) =>
        Assert.Equal(slug, PigmentCode.ToSlug(code));
}
