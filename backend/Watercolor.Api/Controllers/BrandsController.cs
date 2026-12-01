using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Watercolor.Api.Data;
using Watercolor.Api.Dtos;

namespace Watercolor.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BrandsController(AppDbContext db) : ControllerBase
{
    // Her marka-seri çifti ayrı satır (bir marka ileride birden fazla seri içerebilir).
    [HttpGet]
    public async Task<ActionResult<List<BrandDto>>> GetAll(CancellationToken cancellationToken)
    {
        return await db.Paints
            .GroupBy(p => new { p.Brand.Id, p.Brand.Name, p.Brand.Slug, p.LineName })
            .OrderBy(g => g.Key.Name)
            .Select(g => new BrandDto(g.Key.Id, g.Key.Name, g.Key.Slug, g.Key.LineName, g.Count()))
            .ToListAsync(cancellationToken);
    }
}
