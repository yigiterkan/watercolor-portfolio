using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Watercolor.Api.Data;
using Watercolor.Api.Dtos;

namespace Watercolor.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PigmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<PigmentDto>>> GetAll(CancellationToken cancellationToken)
    {
        return await db.Pigments
            .Where(p => !p.Code.StartsWith("PW") && p.Paints.Any())
            .OrderBy(p => p.Code)
            .Select(p => new PigmentDto(p.Code, p.Slug, p.NameEn, p.Paints.Count))
            .ToListAsync(cancellationToken);
    }

    // Pigment ve onu içeren boyalar: GET /api/pigments/pv19
    [HttpGet("{slug}")]
    public async Task<ActionResult<PigmentDetailDto>> GetBySlug(string slug, CancellationToken cancellationToken)
    {
        var pigment = await db.Pigments
            .Where(p => p.Slug == slug.ToLowerInvariant() && !p.Code.StartsWith("PW"))
            .Select(p => new { p.Id, p.Code, p.Slug, p.NameEn })
            .FirstOrDefaultAsync(cancellationToken);
        if (pigment is null) return NotFound();

        var paints = await db.Paints
            .Where(p => p.Pigments.Any(pp => pp.PigmentId == pigment.Id))
            .OrderBy(p => p.Pigments.Count)
            .ThenBy(p => p.Brand.Name)
            .ThenBy(p => p.Name)
            .Select(PaintsController.ToDto)
            .ToListAsync(cancellationToken);

        return new PigmentDetailDto(pigment.Code, pigment.Slug, pigment.NameEn, paints);
    }
}
