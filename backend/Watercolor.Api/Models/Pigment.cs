namespace Watercolor.Api.Models;

public class Pigment
{
    public int Id { get; set; }

    // Colour Index kodu, ör. "PR254", "PB15:3". PB15 ile PB15:3 ayrı kayıttır.
    public string Code { get; set; } = string.Empty;

    // Adreste kullanılan biçim, ör. "pr254", "pb15-3"
    public string Slug { get; set; } = string.Empty;

    // Üreticilerin kullandığı İngilizce ad; eşleştirmede yalnızca kod kullanılır.
    public string? NameEn { get; set; }

    public List<PaintPigment> Paints { get; set; } = [];
}
