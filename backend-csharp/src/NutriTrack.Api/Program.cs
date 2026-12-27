using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using NutriTrack.Application.FoodLogs.Commands;
using NutriTrack.Application.FoodLogs.Queries;
using NutriTrack.Application.Identity.Commands;
using NutriTrack.Domain.DietProtocols;
using NutriTrack.Domain.Persistence;
using NutriTrack.Domain.Repositories;
using NutriTrack.Domain.Security;
using NutriTrack.Domain.ValueObjects;
using NutriTrack.Infrastructure.Persistence;
using NutriTrack.Infrastructure.Persistence.Repositories;
using NutriTrack.Infrastructure.Security;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("NutriTrack")
    ?? throw new InvalidOperationException("Missing ConnectionStrings:NutriTrack configuration");
var jwtSigningSecret = builder.Configuration["Jwt:SigningSecret"]
    ?? throw new InvalidOperationException("Missing Jwt:SigningSecret configuration");
var jwtExpiryMinutes = builder.Configuration.GetValue("Jwt:ExpiryMinutes", 60);

builder.Services.AddDbContext<NutriTrackDbContext>(options => options.UseNpgsql(connectionString));

builder.Services.AddScoped<IUserAccountRepository, EfUserAccountRepository>();
builder.Services.AddScoped<IUserProfileRepository, EfUserProfileRepository>();
builder.Services.AddScoped<IFoodLogRepository, EfFoodLogRepository>();
builder.Services.AddScoped<IUnitOfWork, EfUnitOfWork>();
builder.Services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();
builder.Services.AddSingleton<IJwtTokenService>(
    new JwtTokenService(jwtSigningSecret, TimeSpan.FromMinutes(jwtExpiryMinutes)));

builder.Services.AddMediatR(cfg => cfg.RegisterServicesFromAssembly(typeof(RegisterUserCommand).Assembly));

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSigningSecret))
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<NutriTrackDbContext>();
    await db.Database.MigrateAsync();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapPost("/api/auth/login", async (LoginRequest request, IMediator mediator, CancellationToken cancellationToken) =>
{
    try
    {
        var token = await mediator.Send(new AuthenticateUserCommand(request.Email, request.Password), cancellationToken);
        return Results.Ok(new LoginResponse(token));
    }
    catch (InvalidOperationException)
    {
        return Results.Unauthorized();
    }
});

app.MapPost("/api/auth/register", async (RegisterRequest request, IMediator mediator, CancellationToken cancellationToken) =>
{
    try
    {
        var token = await mediator.Send(new RegisterUserCommand(
            request.Email, request.Password, request.Goals, request.DietProtocol, request.TrackingDimensions), cancellationToken);
        return Results.Ok(new LoginResponse(token));
    }
    catch (InvalidOperationException ex)
    {
        return Results.Conflict(new { error = ex.Message });
    }
});

app.MapPost("/api/food-logs", async (LogFoodRequest request, IMediator mediator, ClaimsPrincipal user, CancellationToken cancellationToken) =>
{
    var userAccountId = Guid.Parse(user.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
    var id = await mediator.Send(new LogFoodCommand(userAccountId, request.Description, request.Calories), cancellationToken);
    return Results.Ok(new { id });
}).RequireAuthorization();

app.MapGet("/api/food-logs", async (IMediator mediator, ClaimsPrincipal user, CancellationToken cancellationToken) =>
{
    var userAccountId = Guid.Parse(user.FindFirstValue(JwtRegisteredClaimNames.Sub)!);
    var logs = await mediator.Send(new ListFoodLogsQuery(userAccountId), cancellationToken);
    return Results.Ok(logs);
}).RequireAuthorization();

app.Run();

public sealed record LoginRequest(string Email, string Password);
public sealed record LoginResponse(string Token);
public sealed record RegisterRequest(string Email, string Password, UserGoals Goals, DietProtocolType DietProtocol, TrackingDimension TrackingDimensions);
public sealed record LogFoodRequest(string Description, int Calories);

public partial class Program { }
