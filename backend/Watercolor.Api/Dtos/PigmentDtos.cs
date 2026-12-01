using System.ComponentModel.DataAnnotations;
using Watercolor.Api.Pigments;

namespace Watercolor.Api.Dtos;

public record BrandDto(int Id, string Name, string Slug, string LineName, int PaintCount);

public record BrandRef(string Name, string Slug);

public record PaintDto(
    int Id,
    BrandRef Brand,
    string LineName,
    string Code,
    string Name,
    List<string> Pigments,
    string? OtherColorants,
    bool IsDiscontinued,
    string SourceUrl,
    DateOnly CheckedAt);

public record PaintMatchDto(
    PaintDto Paint,
    MatchLevel Level,
    List<string> SharedPigments,
    List<string> MissingPigments,
    List<string> ExtraPigments);

// canMatch false ise kaynak boyanın Colour Index kodu yoktur; eşleşme aranamaz.
public record PaintMatchesDto(PaintDto Paint, bool CanMatch, List<PaintMatchDto> Matches);

public record PigmentDto(string Code, string Slug, string? NameEn, int PaintCount);

public record PigmentDetailDto(string Code, string Slug, string? NameEn, List<PaintDto> Paints);

public class PaintQuery
{
    [StringLength(100)]
    public string? Search { get; set; }

    // Marka slug'ı, ör. "mijello"
    [StringLength(100)]
    public string? Brand { get; set; }

    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;
}

public class MatchQuery
{
    // Yalnızca bu markadaki karşılıklar, ör. kullanıcının kendi markası
    [StringLength(100)]
    public string? Brand { get; set; }
}
