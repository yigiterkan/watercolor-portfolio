namespace Watercolor.Api.Models;

public class Brand
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;

    public List<Paint> Paints { get; set; } = [];
}
