using Microsoft.EntityFrameworkCore;
using WashGo.Application.DTOs.Services;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class ServiceCatalogService(ApplicationDbContext context)
    : IServiceCatalogService
{
    public async Task<List<ServiceResponse>> GetAvailableAsync(Guid carWashId)
    {
        var exists = await context.CarWashes
            .AsNoTracking()
            .AnyAsync(c => c.Id == carWashId);

        if (!exists)
            throw new KeyNotFoundException("Lava-jato não encontrado.");

        return await context.ServiceTypes
            .AsNoTracking()
            .Where(s => s.CarWashId == carWashId &&
                        s.Status == ServiceStatusEnu.ATIVO)
            .OrderBy(s => s.Nome)
            .Select(s => new ServiceResponse
            {
                Id = s.Id,
                Nome = s.Nome,
                Descricao = s.Descricao,
                DuracaoMinutos = s.DuracaoMinutos,
                Status = s.Status,
                Precos = s.Precos.Select(p => new ServicePriceRequest
                {
                    VehicleCategory = p.VehicleCategory,
                    Price = p.Price
                }).ToList()
            })
            .ToListAsync();
    }
}
