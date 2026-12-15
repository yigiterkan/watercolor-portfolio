using Watercolor.Api.Pigments;

namespace Watercolor.Api.Tests;

public class PigmentDataTests
{
    // Repodaki gerçek veri dosyaları: data/pigments
    private static readonly string DataDirectory = Path.GetFullPath(
        Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "data", "pigments"));

    private static PigmentFile Pigments(params string[] codes) => new([.. codes.Select(c => new PigmentEntry(c, null))]);

    private static BrandFile Brand(params PaintEntry[] paints) =>
        new("Test", "test", "Line", "https://example.com/chart", new DateOnly(2026, 12, 1), [.. paints]);

    [Fact]
    public async Task Repository_data_files_are_valid()
    {
        var (pigments, brands) = await PigmentImporter.LoadAsync(DataDirectory);

        Assert.Empty(PigmentImporter.Validate(pigments, brands));
        Assert.Equal(7, brands.Count);
        Assert.All(brands, b => Assert.NotEmpty(b.Paints));
    }

    [Theory]
    [InlineData("mijello", "W519", "PR122")]
    [InlineData("mijello", "W572", "PR179")]
    [InlineData("winsor-newton", "permanent-rose", "PV19")]
    [InlineData("da-vinci", "251", "PBk6")]
    public async Task Confirmed_corrections_and_key_examples_stay_in_the_data(string brand, string code, string pigment)
    {
        var (_, brands) = await PigmentImporter.LoadAsync(DataDirectory);

        var paint = brands.Single(b => b.Slug == brand).Paints.Single(p => p.Code == code);
        Assert.Contains(pigment, paint.Pigments);
    }

    [Fact]
    public void Unknown_pigment_in_a_paint_is_reported()
    {
        var errors = PigmentImporter.Validate(Pigments("PR122"), [Brand(new PaintEntry("1", "Rose", ["PR122", "PV19"], null))]);

        Assert.Contains(errors, e => e.Contains("'PV19'"));
    }

    [Fact]
    public void Duplicate_paint_codes_and_invalid_pigment_codes_are_reported()
    {
        var errors = PigmentImporter.Validate(
            Pigments("PR122", "R179"),
            [Brand(new PaintEntry("1", "Rose", ["PR122"], null), new PaintEntry("1", "Maroon", ["PR122"], null))]);

        Assert.Contains(errors, e => e.Contains("'R179'"));
        Assert.Contains(errors, e => e.Contains("iki kez"));
    }

    [Fact]
    public void Valid_data_has_no_errors()
    {
        var errors = PigmentImporter.Validate(Pigments("PR122"), [Brand(new PaintEntry("1", "Rose", ["PR122"], null))]);

        Assert.Empty(errors);
    }

    [Theory]
    [InlineData(new[] { "PW6" }, false, true)]            // titanyum beyazı
    [InlineData(new[] { "PW4" }, false, true)]            // Çin beyazı
    [InlineData(new[] { "PW20", "PR101" }, false, true)]  // mika içeren sim boya
    [InlineData(new string[0], true, true)]               // kodu olmayan metalik
    [InlineData(new[] { "PO73", "PW6" }, false, false)]   // beyaz katılmış renk kalır
    [InlineData(new[] { "PV19" }, false, false)]
    public void White_and_shimmer_paints_are_excluded_from_the_guide(string[] pigments, bool effect, bool excluded) =>
        Assert.Equal(excluded, new PaintEntry("1", "x", [.. pigments], null, Effect: effect).IsExcludedFromGuide);
}
