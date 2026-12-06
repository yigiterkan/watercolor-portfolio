using System.Globalization;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Localization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Localization;
using Microsoft.IdentityModel.Tokens;
using Watercolor.Api;
using Watercolor.Api.Auth;
using Watercolor.Api.Data;
using Watercolor.Api.Hubs;
using Watercolor.Api.Models;
using Watercolor.Api.Payments;
using Watercolor.Api.Pigments;
using Watercolor.Api.Services;
using Watercolor.Api.Storage;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services
    .AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;

        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
        options.Lockout.AllowedForNewUsers = true;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

var jwtSection = builder.Configuration.GetSection("Jwt");
var jwt = jwtSection.Get<JwtOptions>() ?? new JwtOptions();
if (Encoding.UTF8.GetByteCount(jwt.Key) < 32)
    throw new InvalidOperationException(
        "Jwt:Key tanımlı değil veya 32 bayttan kısa. Geliştirmede: dotnet user-secrets set \"Jwt:Key\" \"<rastgele-uzun-anahtar>\"");

builder.Services.Configure<JwtOptions>(jwtSection);
builder.Services.AddScoped<TokenService>();
builder.Services.AddSingleton<IImageStorage, LocalImageStorage>();
builder.Services.AddScoped<OrderCancellation>();
builder.Services.Configure<PaymentOptions>(builder.Configuration.GetSection("Payments"));
builder.Services.Configure<IyzicoOptions>(builder.Configuration.GetSection("Iyzico"));
builder.Services.AddScoped<PaymentService>();
builder.Services.AddScoped<PigmentImporter>();
builder.Services.AddHostedService<PaymentExpiryService>();

// iyzico anahtarları yoksa geliştirme ortamında test ödeme sayfası kullanılır; canlıda asla.
var iyzicoConfigured = builder.Configuration.GetSection("Iyzico").Get<IyzicoOptions>()?.IsConfigured == true;
if (!iyzicoConfigured && builder.Environment.IsDevelopment())
    builder.Services.AddSingleton<IPaymentGateway, FakePaymentGateway>();
else
    builder.Services.AddScoped<IPaymentGateway, IyzicoPaymentGateway>();
builder.Services.AddSignalR();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Claim adları token'daki gibi kalsın ("sub", "role"); eski uzun XML adlarına çevrilmesin.
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
            NameClaimType = "name",
            RoleClaimType = "role",
        };

        // WebSocket bağlantısı Authorization başlığı gönderemediği için SignalR token'ı adreste taşır.
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var token = context.Request.Query["access_token"];
                if (!string.IsNullOrEmpty(token) && context.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                    context.Token = token;
                return Task.CompletedTask;
            },
        };
    });

// Hesap kilitleme tek hesabı korur; bu sınır çok sayıda farklı e-postanın denenmesini yavaşlatır.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(RateLimitPolicies.Auth, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.Headers.RetryAfter = "60";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = context.HttpContext.RequestServices.GetRequiredService<IStringLocalizer<SharedResource>>()["TooManyRequests"],
            },
            cancellationToken);
    };
});

builder.Services.AddLocalization();

builder.Services.AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddOpenApi();

var app = builder.Build();

// Pigment verisini aktarmak için: dotnet run -- import-pigments [klasör]
if (args.Length > 0 && args[0] == "import-pigments")
{
    var directory = args.Length > 1 ? args[1] : Path.Combine(app.Environment.ContentRootPath, "..", "..", "data", "pigments");
    using var scope = app.Services.CreateScope();
    var result = await scope.ServiceProvider.GetRequiredService<PigmentImporter>().ImportAsync(Path.GetFullPath(directory));
    Console.WriteLine($"Pigment verisi aktarıldı: {result}");
    return;
}

if (app.Services.GetRequiredService<IPaymentGateway>() is FakePaymentGateway)
    app.Logger.LogWarning("iyzico anahtarları tanımlı değil: TEST ödeme sayfası kullanılıyor, gerçek ödeme alınmaz.");

using (var scope = app.Services.CreateScope())
{
    await IdentitySeeder.SeedAsync(scope.ServiceProvider);
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

var uiCultures = new[] { new CultureInfo("tr"), new CultureInfo("en") };
app.UseRequestLocalization(new RequestLocalizationOptions
{
    DefaultRequestCulture = new RequestCulture(CultureInfo.InvariantCulture, uiCultures[0]),
    SupportedCultures = [CultureInfo.InvariantCulture],
    SupportedUICultures = uiCultures,
    RequestCultureProviders = [new AcceptLanguageHeaderRequestCultureProvider()],
});

var uploadsRoot = LocalImageStorage.GetRoot(app.Environment);
Directory.CreateDirectory(uploadsRoot);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsRoot),
    RequestPath = LocalImageStorage.RequestPath,
    OnPrepareResponse = context => context.Context.Response.Headers.XContentTypeOptions = "nosniff",
});

app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<AdminHub>(AdminHub.Path);

app.Run();
