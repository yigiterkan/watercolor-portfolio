using System.Globalization;
using System.Xml.Linq;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Watercolor.Api.Tests;

public class LocalizationTests
{
    private static readonly string ResourcesDirectory = Path.GetFullPath(
        Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "Watercolor.Api", "Resources"));

    private static Dictionary<string, string> ReadResx(string fileName) =>
        XDocument.Load(Path.Combine(ResourcesDirectory, fileName))
            .Root!.Elements("data")
            .ToDictionary(d => (string)d.Attribute("name")!, d => (string)d.Element("value")!);

    private static IStringLocalizer CreateLocalizer() =>
        new ResourceManagerStringLocalizerFactory(
                Options.Create(new LocalizationOptions()),
                NullLoggerFactory.Instance)
            .Create(typeof(SharedResource));

    [Fact]
    public void Turkish_and_English_resources_have_the_same_keys()
    {
        var tr = ReadResx("SharedResource.resx");
        var en = ReadResx("SharedResource.en.resx");

        Assert.Equal(tr.Keys.Order(), en.Keys.Order());
        Assert.All(en, pair => Assert.False(string.IsNullOrWhiteSpace(pair.Value), pair.Key));
    }

    [Fact]
    public void Format_placeholders_match_between_languages()
    {
        var tr = ReadResx("SharedResource.resx");
        var en = ReadResx("SharedResource.en.resx");

        static string Placeholders(string text) =>
            string.Join(',', System.Text.RegularExpressions.Regex.Matches(text, @"\{\d+\}").Select(m => m.Value).Order());

        Assert.All(tr, pair => Assert.Equal(Placeholders(pair.Value), Placeholders(en[pair.Key])));
    }

    [Theory]
    [InlineData("tr", "E-posta veya şifre hatalı.")]
    [InlineData("en", "Incorrect email or password.")]
    [InlineData("de", "E-posta veya şifre hatalı.")]
    public void Localizer_returns_the_message_for_the_ui_culture(string culture, string expected)
    {
        var previous = CultureInfo.CurrentUICulture;
        try
        {
            CultureInfo.CurrentUICulture = new CultureInfo(culture);
            var message = CreateLocalizer()["InvalidCredentials"];

            Assert.False(message.ResourceNotFound);
            Assert.Equal(expected, message.Value);
        }
        finally
        {
            CultureInfo.CurrentUICulture = previous;
        }
    }
}
