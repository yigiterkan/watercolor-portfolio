using System.Text.RegularExpressions;

namespace Watercolor.Api.Pigments;

// data/pigments altındaki JSON dosyalarının biçimi.
public record PigmentFile(List<PigmentEntry> Pigments);

public record PigmentEntry(string Code, string? NameEn);

public record BrandFile(
    string Brand,
    string Slug,
    string Line,
    string SourceUrl,
    DateOnly CheckedAt,
    List<PaintEntry> Paints);

public record PaintEntry(
    string Code,
    string Name,
    List<string> Pigments,
    List<string>? OtherColorants,
    bool Discontinued = false,
    bool Effect = false)
{
    // Beyaz boyalar ve sim/metalik boyalar rehbere alınmaz (proje kararı); kaynak dosyalarda yine durur.
    public bool IsExcludedFromGuide =>
        Effect ||
        Pigments.Contains("PW20") ||
        (Pigments.Count > 0 && Pigments.All(PigmentCode.IsWhite));
}

public static partial class PigmentCode
{
    // P + renk grubu (R, O, Y, G, B, V, W, M, Br, Bk); boyalar için B + grup; doğal boyalar için N + grup.
    [GeneratedRegex(@"^(P(Bk|Br|R|O|Y|G|B|V|W|M)|B[VRYGB]|N[RYB])\d{1,3}(:\d)?$")]
    private static partial Regex CodePattern();

    public static bool IsValid(string code) => CodePattern().IsMatch(code);

    public static string ToSlug(string code) => code.ToLowerInvariant().Replace(':', '-');

    // Pigment White (PW…): eşleştirmede hesaba katılmaz.
    public static bool IsWhite(string code) => code.StartsWith("PW", StringComparison.Ordinal);
}
