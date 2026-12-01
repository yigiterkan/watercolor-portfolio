namespace Watercolor.Api.Models;

// Bir markanın tek bir boya rengi. Ad üreticinin yazdığı gibi tutulur, çevrilmez.
public class Paint
{
    public int Id { get; set; }

    public int BrandId { get; set; }
    public Brand Brand { get; set; } = null!;

    public string LineName { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    public string SourceUrl { get; set; } = string.Empty;
    public DateOnly CheckedAt { get; set; }
    public bool IsDiscontinued { get; set; }

    // Colour Index kodu olmayan bileşenler (ör. floresan pigment, efekt pigmenti). Doluysa bileşim eksik sayılır.
    public string? OtherColorants { get; set; }

    public List<PaintPigment> Pigments { get; set; } = [];
}
