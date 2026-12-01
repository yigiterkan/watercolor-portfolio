using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Watercolor.Api.Data;
using Watercolor.Api.Models;

namespace Watercolor.Api.Pigments;

public record ImportResult(int Pigments, int Brands, int Added, int Updated, int Removed);

// data/pigments altındaki JSON dosyalarını veritabanına yazar. Tekrar çalıştırılabilir:
// dosyada olan eklenir ya da güncellenir, bir marka serisinde artık olmayan boyalar silinir.
// Beyaz ve sim boyalar aktarılmaz (PaintEntry.IsExcludedFromGuide).
public class PigmentImporter(AppDbContext db, ILogger<PigmentImporter> logger)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task<ImportResult> ImportAsync(string directory, CancellationToken cancellationToken = default)
    {
        var (pigmentFile, brandFiles) = await LoadAsync(directory, cancellationToken);

        // Önce her şey doğrulanır; hata varsa veritabanına hiçbir şey yazılmaz.
        var errors = Validate(pigmentFile, brandFiles);
        if (errors.Count > 0)
            throw new InvalidDataException("Pigment verisi geçersiz:\n" + string.Join('\n', errors));

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var pigments = await db.Pigments.ToDictionaryAsync(p => p.Code, cancellationToken);
        foreach (var entry in pigmentFile.Pigments)
        {
            if (!pigments.TryGetValue(entry.Code, out var pigment))
            {
                pigment = new Pigment { Code = entry.Code };
                db.Pigments.Add(pigment);
                pigments[entry.Code] = pigment;
            }
            pigment.Slug = PigmentCode.ToSlug(entry.Code);
            pigment.NameEn = entry.NameEn;
        }
        await db.SaveChangesAsync(cancellationToken);

        int added = 0, updated = 0, removed = 0;
        foreach (var file in brandFiles)
        {
            var brand = await db.Brands.FirstOrDefaultAsync(b => b.Slug == file.Slug, cancellationToken);
            if (brand is null)
            {
                brand = new Brand { Slug = file.Slug };
                db.Brands.Add(brand);
            }
            brand.Name = file.Brand;
            await db.SaveChangesAsync(cancellationToken);

            var existing = await db.Paints
                .Include(p => p.Pigments)
                .Where(p => p.BrandId == brand.Id && p.LineName == file.Line)
                .ToDictionaryAsync(p => p.Code, cancellationToken);

            foreach (var entry in file.Paints.Where(p => !p.IsExcludedFromGuide))
            {
                if (existing.Remove(entry.Code, out var paint)) updated++;
                else
                {
                    paint = new Paint { BrandId = brand.Id, LineName = file.Line, Code = entry.Code };
                    db.Paints.Add(paint);
                    added++;
                }

                paint.Name = entry.Name;
                paint.SourceUrl = file.SourceUrl;
                paint.CheckedAt = file.CheckedAt;
                paint.IsDiscontinued = entry.Discontinued;
                paint.OtherColorants = entry.OtherColorants is { Count: > 0 } other ? string.Join("; ", other) : null;
                paint.Pigments.Clear();
                foreach (var code in entry.Pigments)
                    paint.Pigments.Add(new PaintPigment { Pigment = pigments[code] });
            }

            removed += existing.Count;
            db.Paints.RemoveRange(existing.Values);
            await db.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);

        var result = new ImportResult(pigmentFile.Pigments.Count, brandFiles.Count, added, updated, removed);
        logger.LogInformation("Pigment verisi aktarıldı: {Result}", result);
        return result;
    }

    internal static async Task<(PigmentFile Pigments, List<BrandFile> Brands)> LoadAsync(string directory, CancellationToken cancellationToken = default)
    {
        var pigmentFile = await ReadAsync<PigmentFile>(Path.Combine(directory, "pigments.json"), cancellationToken);
        var brandFiles = new List<BrandFile>();
        foreach (var path in Directory.GetFiles(directory, "*.json").Where(p => Path.GetFileName(p) != "pigments.json").Order())
            brandFiles.Add(await ReadAsync<BrandFile>(path, cancellationToken));
        return (pigmentFile, brandFiles);
    }

    internal static List<string> Validate(PigmentFile pigmentFile, List<BrandFile> brandFiles)
    {
        var errors = new List<string>();

        var codes = new HashSet<string>();
        foreach (var p in pigmentFile.Pigments)
        {
            if (!PigmentCode.IsValid(p.Code)) errors.Add($"pigments.json: geçersiz kod '{p.Code}'");
            if (!codes.Add(p.Code)) errors.Add($"pigments.json: '{p.Code}' iki kez geçiyor");
        }

        foreach (var file in brandFiles)
        {
            if (string.IsNullOrWhiteSpace(file.Brand) || string.IsNullOrWhiteSpace(file.Slug) || string.IsNullOrWhiteSpace(file.Line))
                errors.Add($"{file.Slug}: marka adı, slug ve seri zorunlu");
            if (!Uri.TryCreate(file.SourceUrl, UriKind.Absolute, out _))
                errors.Add($"{file.Slug}: kaynak adresi geçersiz");

            var paintCodes = new HashSet<string>();
            foreach (var paint in file.Paints)
            {
                if (string.IsNullOrWhiteSpace(paint.Code) || string.IsNullOrWhiteSpace(paint.Name))
                    errors.Add($"{file.Slug}: kodu ya da adı boş bir boya var");
                if (!paintCodes.Add(paint.Code))
                    errors.Add($"{file.Slug}: '{paint.Code}' kodu iki kez geçiyor");
                foreach (var code in paint.Pigments.Where(c => !codes.Contains(c)))
                    errors.Add($"{file.Slug} / {paint.Code}: '{code}' pigments.json'da yok");
            }
        }

        return errors;
    }

    private static async Task<T> ReadAsync<T>(string path, CancellationToken cancellationToken)
    {
        await using var stream = File.OpenRead(path);
        return await JsonSerializer.DeserializeAsync<T>(stream, Json, cancellationToken)
            ?? throw new InvalidDataException($"{path} okunamadı");
    }
}
