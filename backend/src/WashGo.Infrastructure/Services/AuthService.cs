using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using WashGo.Application.DTOs.Auth;
using WashGo.Application.Interfaces;
using WashGo.Application.Exceptions;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class AuthService : IAuthService
{
    private const int MinPasswordLength = 8;

    // Hash "de mentira" usado quando o e-mail não existe, para o login levar
    // o mesmo tempo nos dois casos (evita descobrir e-mails cadastrados pelo tempo de resposta).
    private static readonly string DummyHash =
        new PasswordHasher<User>().HashPassword(null!, "senha-falsa-para-igualar-o-tempo");

    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IJwtService _jwtService;

    public AuthService(
        ApplicationDbContext context,
        IPasswordHasher<User> passwordHasher,
        IJwtService jwtService)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtService = jwtService;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request)
    {
        // Normaliza ANTES de usar (Trim em null estourava NullReferenceException).
        var nome = request.Nome?.Trim();
        var email = request.Email?.Trim().ToLowerInvariant();

        if (string.IsNullOrWhiteSpace(nome) ||
            string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(request.Senha))
            throw new BadRequestException("Preencha os campos obrigatórios.");

        if (request.Senha.Length < MinPasswordLength)
            throw new BadRequestException($"A senha deve ter no mínimo {MinPasswordLength} caracteres.");

        if (!Enum.IsDefined(request.TipoUsuario))
            throw new BadRequestException("Tipo de usuário inválido.");

        if (await _context.Users.AnyAsync(u => u.Email == email))
            throw new ConflictException("E-mail já cadastrado.");

        var user = new User
        {
            Nome = nome,
            Email = email,
            Telefone = request.Telefone?.Trim() ?? string.Empty,
            TipoUsuario = request.TipoUsuario
        };
        user.SenhaHash = _passwordHasher.HashPassword(user, request.Senha);

        _context.Users.Add(user);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
                                           { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Dois cadastros simultâneos passam pelo AnyAsync; o índice único do banco é quem garante.
            throw new ConflictException("E-mail já cadastrado.");
        }

        return ToAuthResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request)
    {
        var email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        var senha = request.Senha ?? string.Empty;

        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user is null)
        {
            _passwordHasher.VerifyHashedPassword(null!, DummyHash, senha);
            throw new UnauthorizedAccessException("E-mail ou senha inválidos.");
        }

        var result = _passwordHasher.VerifyHashedPassword(user, user.SenhaHash, senha);

        if (result == PasswordVerificationResult.Failed)
            throw new UnauthorizedAccessException("E-mail ou senha inválidos.");

        // O Identity avisa quando o algoritmo/iterações do hash foram atualizados.
        if (result == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.SenhaHash = _passwordHasher.HashPassword(user, senha);
            await _context.SaveChangesAsync();
        }

        return ToAuthResponse(user);
    }

    public async Task<MeResponse> GetMeAsync(Guid userId)
    {
        var user = await _context.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId)
            ?? throw new UnauthorizedAccessException("Usuário não encontrado.");

        return new MeResponse
        {
            Id = user.Id,
            Nome = user.Nome,
            Email = user.Email,
            Telefone = user.Telefone,
            TipoUsuario = user.TipoUsuario,
            Cidade = user.Cidade,
            Estado = user.Estado
        };
    }

    private AuthResponse ToAuthResponse(User user) => new()
    {
        Id = user.Id,
        Nome = user.Nome,
        Email = user.Email,
        TipoUsuario = user.TipoUsuario,
        Token = _jwtService.GenerateToken(user)
    };
}
