using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using WashGo.Api.Middleware;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Infrastructure.Authentication;
using WashGo.Infrastructure.Persistence;
using WashGo.Infrastructure.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllers()
    // Enums viajam como texto ("CLIENTE"/"DONO") em vez de número. Mais legível no front.
    .AddJsonOptions(o =>
            o.JsonSerializerOptions.Converters
            .Add(new JsonStringEnumConverter())
        );

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Erros -> ProblemDetails
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Banco de dados
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Serviços de autenticação
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IJwtService, JwtService>();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

// Serviços de cadastro de horários
builder.Services.AddScoped<ICarWashService, CarWashService>();

// Serviços do lava-jato
builder.Services.AddScoped<IServiceService, ServiceService>();
builder.Services.AddScoped<IBookingService, BookingService>();

// Serviços de busca de carros e lava-jatos
builder.Services.AddScoped<IVehicleService, VehicleService>();
builder.Services.AddScoped<IServiceCatalogService, ServiceCatalogService>();

// Serviços de cadastro de chave Pix
builder.Services.AddScoped<IPixKeyService, PixKeyService>();

// Serviços de Avaliação e MeuPerfil
builder.Services.AddScoped<IReviewService, ReviewService>();
builder.Services.AddScoped<IProfileService, ProfileService>();

// Serviços da api da tabela FIPE
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<IFipeService, FipeService>(client =>
{
    client.BaseAddress = new Uri("https://fipe.parallelum.com.br/api/v2/");  // a barra final é importante
    client.Timeout = TimeSpan.FromSeconds(10);

    // Opcional: token grátis em https://fipe.api.br (sobe o limite diário de 500 para 1.000)
    var token = builder.Configuration["Fipe:Token"];   // dotnet user-secrets set "Fipe:Token" "..."
    if (!string.IsNullOrWhiteSpace(token))
        client.DefaultRequestHeaders.Add("X-Subscription-Token", token);
});

// JWT
var jwt = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>()
    ?? throw new InvalidOperationException("Seção Jwt não configurada.");

if (string.IsNullOrWhiteSpace(jwt.Issuer) || string.IsNullOrWhiteSpace(jwt.Audience))
    throw new InvalidOperationException("Jwt:Issuer e Jwt:Audience são obrigatórios.");

// HS256 precisa de pelo menos 256 bits (32 bytes) para ser seguro.
if (Encoding.UTF8.GetByteCount(jwt.Key) < 32)
    throw new InvalidOperationException("Jwt:Key deve ter pelo menos 32 caracteres.");

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection(JwtSettings.SectionName));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;   // mantém "sub" e "role" com o nome original

        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt.Issuer,

            ValidateAudience = true,
            ValidAudience = jwt.Audience,

            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),

            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),

            NameClaimType = "sub",
            RoleClaimType = "role"          // permite [Authorize(Roles = "DONO")]
        };
    });

builder.Services.AddAuthorization();

// CORS: libera o front (Vite) em desenvolvimento
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                     ?? ["http://localhost:5173"];

builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

// Limite de tentativas em login/cadastro: 10 por minuto por IP
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            httpContext.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1)
            }));
});

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors();
app.UseRateLimiter();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
