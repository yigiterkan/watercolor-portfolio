using System.Linq.Expressions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Watercolor.Api.Data;
using Watercolor.Api.Dtos;
using Watercolor.Api.Models;
using Watercolor.Api.Pigments;

namespace Watercolor.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaintsController(AppDbContext db) : ControllerBase
{
    // Eğitmenin söylediği boyayı bulmak için: GET /api/paints?brand=winsor-newton&search=permanent rose
    [HttpGet]
    public async Task<ActionResult<PagedResult<PaintDto>>> Search([FromQuery] PaintQuery query, CancellationToken cancellationToken)
    {
        var paints = db.Paints.AsQueryable();

        if (!string.IsNullOrWhiteSpace(query.Brand))
            paints = paints.Where(p => p.Brand.Slug == query.Brand);

        // Her kelime adın ya da kodun içinde geçmeli: "rose perm" -> "Permanent Rose"
        foreach (var word in (query.Search ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var pattern = $"%{EscapeLike(word)}%";
            paints = paints.Where(p => EF.Functions.ILike(p.Name, pattern, "\\") || EF.Functions.ILike(p.Code, pattern, "\\"));
        }

        var totalCount = await paints.CountAsync(cancellationToken);
        var items = await paints
            .OrderBy(p => p.Brand.Name)
            .ThenBy(p => p.Name)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(ToDto)
            .ToListAsync(cancellationToken);

        return new PagedResult<PaintDto>(items, totalCount, query.Page, query.PageSize);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PaintDto>> GetById(int id, CancellationToken cancellationToken)
    {
        var paint = await db.Paints.Where(p => p.Id == id).Select(ToDto).FirstOrDefaultAsync(cancellationToken);
        return paint is null ? NotFound() : paint;
    }

    // Boyanın diğer markalardaki karşılıkları: GET /api/paints/{id}/matches?brand=mijello
    [HttpGet("{id:int}/matches")]
    public async Task<ActionResult<PaintMatchesDto>> Matches(int id, [FromQuery] MatchQuery query, CancellationToken cancellationToken)
    {
        var source = await db.Paints.Where(p => p.Id == id).Select(ToDto).FirstOrDefaultAsync(cancellationToken);
        if (source is null) return NotFound();

        var sourceComposition = new PaintComposition(source.Id, source.Pigments, source.OtherColorants is not null);
        if (!PaintMatcher.CanMatch(sourceComposition))
            return new PaintMatchesDto(source, false, []);

        // Yalnızca en az bir ortak pigmenti olan boyalar veritabanından çekilir.
        var candidates = db.Paints.Where(p => p.Id != id && p.Pigments.Any(pp => source.Pigments.Contains(pp.Pigment.Code)));
        if (!string.IsNullOrWhiteSpace(query.Brand))
            candidates = candidates.Where(p => p.Brand.Slug == query.Brand);

        var candidatePaints = await candidates.Select(ToDto).ToListAsync(cancellationToken);
        var byId = candidatePaints.ToDictionary(p => p.Id);

        var matches = PaintMatcher
            .FindMatches(sourceComposition, candidatePaints.Select(p => new PaintComposition(p.Id, p.Pigments, p.OtherColorants is not null)))
            .Select(m => new PaintMatchDto(byId[m.PaintId], m.Level, [.. m.SharedPigments], [.. m.MissingPigments], [.. m.ExtraPigments]))
            .ToList();

        return new PaintMatchesDto(source, true, matches);
    }

    private static string EscapeLike(string value) =>
        value.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");

    internal static readonly Expression<Func<Paint, PaintDto>> ToDto = p => new PaintDto(
        p.Id,
        new BrandRef(p.Brand.Name, p.Brand.Slug),
        p.LineName,
        p.Code,
        p.Name,
        p.Pigments.Select(pp => pp.Pigment.Code).OrderBy(c => c).ToList(),
        p.OtherColorants,
        p.IsDiscontinued,
        p.SourceUrl,
        p.CheckedAt);
}
