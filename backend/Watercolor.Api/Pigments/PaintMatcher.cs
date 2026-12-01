namespace Watercolor.Api.Pigments;

public enum MatchLevel
{
    // İkisi de aynı tek pigmentten yapılmış: aynı pigment, ton farkı olabilir.
    SamePigment,

    // Birden fazla pigment, küme birebir aynı: oranlar farklı olabilir.
    SameComposition,

    // En az bir ortak pigment: benzer olabilir.
    Partial,
}

// Eşleştirmenin girdisi: bir boyanın Colour Index kodları ve kodu olmayan bileşeni olup olmadığı.
public record PaintComposition(int PaintId, IReadOnlyCollection<string> Pigments, bool HasUnlistedColorants);

public record PaintMatch(
    int PaintId,
    MatchLevel Level,
    IReadOnlyList<string> SharedPigments,
    IReadOnlyList<string> MissingPigments,
    IReadOnlyList<string> ExtraPigments,
    double Overlap);

public static class PaintMatcher
{
    // Kaynak boyanın beyaz dışında bilinen bir pigmenti yoksa eşleşme aranmaz.
    public static bool CanMatch(PaintComposition source) => Colored(source).Count > 0;

    private static HashSet<string> Colored(PaintComposition paint) =>
        paint.Pigments.Where(p => !PigmentCode.IsWhite(p)).ToHashSet(StringComparer.Ordinal);

    public static PaintMatch? Match(PaintComposition source, PaintComposition candidate)
    {
        if (source.PaintId == candidate.PaintId || !CanMatch(source)) return null;

        // Beyazlar (PW…) eşleşme sebebi sayılmaz, farklılık olarak da gösterilmez.
        var sourceSet = Colored(source);
        var candidateSet = Colored(candidate);
        if (sourceSet.Count == 0) return null;

        var shared = sourceSet.Intersect(candidateSet).Order(StringComparer.Ordinal).ToList();
        if (shared.Count == 0) return null;

        var missing = sourceSet.Except(candidateSet).Order(StringComparer.Ordinal).ToList();
        var extra = candidateSet.Except(sourceSet).Order(StringComparer.Ordinal).ToList();
        var overlap = (double)shared.Count / sourceSet.Union(candidateSet).Count();

        // Kodu olmayan bir bileşen (ör. floresan pigment) varsa bileşimin tamamı bilinmiyor; en fazla "benzer" denebilir.
        var sameSet = missing.Count == 0 && extra.Count == 0;
        var complete = !source.HasUnlistedColorants && !candidate.HasUnlistedColorants;

        var level = sameSet && complete
            ? (sourceSet.Count == 1 ? MatchLevel.SamePigment : MatchLevel.SameComposition)
            : MatchLevel.Partial;

        return new PaintMatch(candidate.PaintId, level, shared, missing, extra, overlap);
    }

    // En güçlü eşleşme önce; aynı seviyede örtüşmesi yüksek olan önce.
    public static List<PaintMatch> FindMatches(PaintComposition source, IEnumerable<PaintComposition> candidates) =>
        candidates
            .Select(candidate => Match(source, candidate))
            .OfType<PaintMatch>()
            .OrderBy(m => m.Level)
            .ThenByDescending(m => m.Overlap)
            .ThenBy(m => m.ExtraPigments.Count)
            .ToList();
}
