namespace Watercolor.Api.Models;

public class PaintPigment
{
    public int PaintId { get; set; }
    public Paint Paint { get; set; } = null!;

    public int PigmentId { get; set; }
    public Pigment Pigment { get; set; } = null!;
}
