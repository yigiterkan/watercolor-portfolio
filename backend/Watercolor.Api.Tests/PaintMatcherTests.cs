using Watercolor.Api.Pigments;

namespace Watercolor.Api.Tests;

public class PaintMatcherTests
{
    private static int _nextId = 1;

    private static PaintComposition Paint(params string[] pigments) => new(_nextId++, pigments, false);

    private static PaintComposition PaintWithUnlisted(params string[] pigments) => new(_nextId++, pigments, true);

    [Fact]
    public void Same_single_pigment_is_a_same_pigment_match()
    {
        var match = PaintMatcher.Match(Paint("PV19"), Paint("PV19"));

        Assert.NotNull(match);
        Assert.Equal(MatchLevel.SamePigment, match.Level);
        Assert.Equal(["PV19"], match.SharedPigments);
        Assert.Empty(match.MissingPigments);
        Assert.Empty(match.ExtraPigments);
    }

    [Fact]
    public void Same_set_of_several_pigments_is_a_same_composition_match_regardless_of_order()
    {
        var match = PaintMatcher.Match(Paint("PR209", "PY150"), Paint("PY150", "PR209"));

        Assert.NotNull(match);
        Assert.Equal(MatchLevel.SameComposition, match.Level);
        Assert.Equal(1.0, match.Overlap);
    }

    [Fact]
    public void Single_pigment_found_inside_a_mixture_is_only_partial()
    {
        var match = PaintMatcher.Match(Paint("PV19"), Paint("PV19", "PR122"));

        Assert.NotNull(match);
        Assert.Equal(MatchLevel.Partial, match.Level);
        Assert.Equal(["PR122"], match.ExtraPigments);
        Assert.Empty(match.MissingPigments);
    }

    [Fact]
    public void Partial_match_reports_shared_missing_and_extra_pigments()
    {
        var match = PaintMatcher.Match(Paint("PB29", "PBr7", "PBk6"), Paint("PB29", "PV15", "PY42"));

        Assert.NotNull(match);
        Assert.Equal(MatchLevel.Partial, match.Level);
        Assert.Equal(["PB29"], match.SharedPigments);
        Assert.Equal(["PBk6", "PBr7"], match.MissingPigments);
        Assert.Equal(["PV15", "PY42"], match.ExtraPigments);
        Assert.Equal(1.0 / 5, match.Overlap);
    }

    [Fact]
    public void Pigment_variants_with_a_different_suffix_are_different_pigments()
    {
        Assert.Null(PaintMatcher.Match(Paint("PB15"), Paint("PB15:3")));
        Assert.Null(PaintMatcher.Match(Paint("PB15:1"), Paint("PB15:3")));
    }

    [Fact]
    public void Paints_without_a_shared_pigment_do_not_match()
    {
        Assert.Null(PaintMatcher.Match(Paint("PR254"), Paint("PR255", "PY150")));
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public void Unlisted_colorants_on_either_side_limit_the_match_to_partial(bool sourceUnlisted, bool candidateUnlisted)
    {
        var source = sourceUnlisted ? PaintWithUnlisted("PR122") : Paint("PR122");
        var candidate = candidateUnlisted ? PaintWithUnlisted("PR122") : Paint("PR122");

        var match = PaintMatcher.Match(source, candidate);

        Assert.NotNull(match);
        Assert.Equal(MatchLevel.Partial, match.Level);
    }

    [Fact]
    public void A_paint_without_colour_index_codes_cannot_be_matched()
    {
        var source = PaintWithUnlisted();

        Assert.False(PaintMatcher.CanMatch(source));
        Assert.Empty(PaintMatcher.FindMatches(source, [Paint("PY3"), Paint("PR122")]));
    }

    [Fact]
    public void A_paint_never_matches_itself()
    {
        var paint = Paint("PG7");

        Assert.Null(PaintMatcher.Match(paint, paint));
        Assert.Empty(PaintMatcher.FindMatches(paint, [paint]));
    }

    [Fact]
    public void Matches_are_ordered_by_level_then_overlap_then_fewest_extra_pigments()
    {
        var source = Paint("PB15:3", "PG7");
        var partialLow = Paint("PB15:3", "PY3", "PY65");      // 1 / 4
        var partialHigh = Paint("PB15:3", "PG7", "PY3");      // 2 / 3
        var same = Paint("PG7", "PB15:3");
        var partialSmall = Paint("PB15:3");                   // 1 / 2, no extras

        var matches = PaintMatcher.FindMatches(source, [partialLow, partialHigh, same, partialSmall]);

        Assert.Equal([same.PaintId, partialHigh.PaintId, partialSmall.PaintId, partialLow.PaintId], matches.Select(m => m.PaintId));
        Assert.Equal(MatchLevel.SameComposition, matches[0].Level);
        Assert.All(matches.Skip(1), m => Assert.Equal(MatchLevel.Partial, m.Level));
    }

    [Fact]
    public void White_pigments_are_ignored_in_matching()
    {
        var match = PaintMatcher.Match(Paint("PR108"), Paint("PR108", "PW6"));

        Assert.NotNull(match);
        Assert.Equal(MatchLevel.SamePigment, match.Level);
        Assert.Empty(match.ExtraPigments);
    }

    [Fact]
    public void Sharing_only_a_white_pigment_is_not_a_match()
    {
        Assert.Null(PaintMatcher.Match(Paint("PY3", "PW6"), Paint("PR122", "PW6")));
        Assert.False(PaintMatcher.CanMatch(Paint("PW6", "PW4")));
    }
}
