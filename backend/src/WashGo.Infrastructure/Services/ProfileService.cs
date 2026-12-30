using Microsoft.EntityFrameworkCore;
using WashGo.Application.DTOs.Profile;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class ProfileService(ApplicationDbContext context) : IProfileService
{
    private static readonly HashSet<string> Ufs =
    [
        "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"
    ];

    public async Task<ProfileResponse> GetAsync(Guid userId)
    {
        var u = await context.Users.AsNoTracking().FirstOrDefaultAsync(x => x.Id == userId)
            ?? throw new NotFoundException("Usuário não encontrado.");
        return Map(u);
    }

    public async Task<ProfileResponse> UpdateAsync(Guid userId, UpdateProfileRequest request)
    {
        var u = await context.Users.FirstOrDefaultAsync(x => x.Id == userId)
            ?? throw new NotFoundException("Usuário não encontrado.");

        var nome = (request.Nome ?? string.Empty).Trim();
        if (nome.Length < 2 || nome.Length > 80)
            throw new BadRequestException("Informe um nome com 2 a 80 caracteres.");

        // Telefone: opcional; guardamos só os dígitos (DDD + número).
        var telefone = new string((request.Telefone ?? string.Empty).Where(char.IsDigit).ToArray());
        if (telefone.StartsWith("55") && telefone.Length > 11) telefone = telefone[2..];
        if (telefone.Length != 0 && telefone.Length is not (10 or 11))
            throw new BadRequestException("Telefone inválido. Informe o DDD e o número.");

        var cidade = (request.Cidade ?? string.Empty).Trim();
        var estado = (request.Estado ?? string.Empty).Trim().ToUpperInvariant();
        if (cidade.Length > 80) throw new BadRequestException("Cidade muito longa.");
        if ((cidade.Length == 0) != (estado.Length == 0))
            throw new BadRequestException("Informe cidade e estado juntos.");
        if (estado.Length != 0 && !Ufs.Contains(estado))
            throw new BadRequestException("Estado inválido. Use a sigla (ex.: SP).");

        u.Nome = nome;
        u.Telefone = telefone;
        u.Cidade = cidade.Length == 0 ? null : cidade;
        u.Estado = estado.Length == 0 ? null : estado;

        await context.SaveChangesAsync();
        return Map(u);
    }

    private static ProfileResponse Map(Domain.Entities.User u) => new()
    {
        Id = u.Id, Nome = u.Nome, Email = u.Email, Telefone = u.Telefone, Cidade = u.Cidade, Estado = u.Estado
    };
}
