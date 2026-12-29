using Microsoft.EntityFrameworkCore;
using WashGo.Application.Common;
using WashGo.Application.DTOs.Pix;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class PixKeyService(ApplicationDbContext context) : IPixKeyService
{
    public async Task<PixKeyResponse> GetAsync(Guid donoId)
    {
        var c = await context.CarWashes.AsNoTracking().FirstOrDefaultAsync(x => x.DonoId == donoId)
            ?? throw new NotFoundException("Cadastre seu lava-jato antes de configurar o Pix.");
        return Map(c.PixTipoChave, c.PixChave);
    }

    public async Task<PixKeyResponse> SaveAsync(Guid donoId, SavePixKeyRequest request)
    {
        var c = await context.CarWashes.FirstOrDefaultAsync(x => x.DonoId == donoId)
            ?? throw new NotFoundException("Cadastre seu lava-jato antes de configurar o Pix.");

        if (!Enum.IsDefined(request.Tipo))
            throw new BadRequestException("Tipo de chave inválido.");

        c.PixTipoChave = request.Tipo;
        c.PixChave = PixKeys.Normalize(request.Tipo, request.Chave);
        c.AtualizadoEm = DateTime.UtcNow;
        await context.SaveChangesAsync();
        return Map(c.PixTipoChave, c.PixChave);
    }

    private static PixKeyResponse Map(Domain.Enums.PixKeyTypeEnu? tipo, string? chave) => new()
    {
        Configurada = tipo is not null && !string.IsNullOrEmpty(chave),
        Tipo = tipo,
        Chave = chave
    };
}
