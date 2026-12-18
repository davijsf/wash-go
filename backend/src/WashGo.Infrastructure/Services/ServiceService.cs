
using Microsoft.EntityFrameworkCore;
using WashGo.Application.DTOs.Services;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class ServiceService : IServiceService
{
    private readonly ApplicationDbContext _context;

    public ServiceService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<ServiceResponse>> GetAllAsync(Guid donoId)
    {
        var carWash = await GetCarWashAsync(donoId);

        var services = await _context.ServiceTypes
            .AsNoTracking()
            .Include(s => s.Precos)
            .Where(s => s.CarWashId == carWash.Id)
            .OrderBy(s => s.Nome)
            .ToListAsync();

        return services.Select(MapToResponse).ToList();
    }

    public async Task<ServiceResponse> CreateAsync(
        Guid donoId,
        CreateServiceRequest request)
    {
        var carWash = await GetCarWashAsync(donoId);

        ValidateServiceData(
            request.Nome,
            request.DuracaoMinutos,
            request.Precos
        );

        await ValidateUniqueNameAsync(
            carWash.Id,
            request.Nome
        );

        var service = new ServiceType
        {
            Id = Guid.NewGuid(),
            CarWashId = carWash.Id,
            Nome = request.Nome.Trim(),
            Descricao = request.Descricao.Trim(),
            DuracaoMinutos = request.DuracaoMinutos,
            Status = Domain.Enums.ServiceStatusEnu.ATIVO,
            CriadoEm = DateTime.UtcNow,
            Precos = request.Precos.Select(p => new ServicePrice
            {
                Id = Guid.NewGuid(),
                VehicleCategory = p.VehicleCategory,
                Price = p.Price
            }).ToList()
        };

        _context.ServiceTypes.Add(service);

        await _context.SaveChangesAsync();

        return MapToResponse(service);
    }

    public async Task<ServiceResponse> UpdateAsync(
    Guid donoId,
    Guid serviceId,
    UpdateServiceRequest request)
    {
        var carWash = await GetCarWashAsync(donoId);

        ValidateServiceData(
            request.Nome,
            request.DuracaoMinutos,
            request.Precos
        );

        await ValidateUniqueNameAsync(
            carWash.Id,
            request.Nome,
            serviceId
        );

        var service = await _context.ServiceTypes
            .Include(s => s.Precos)
            .FirstOrDefaultAsync(s =>
                s.Id == serviceId &&
                s.CarWashId == carWash.Id
            );

        if (service is null)
            throw new KeyNotFoundException("Serviço não encontrado.");

        // Atualiza os dados principais do serviço
        service.Nome = request.Nome.Trim();
        service.Descricao = request.Descricao.Trim();
        service.DuracaoMinutos = request.DuracaoMinutos;
        service.Status = request.Status;
        service.AtualizadoEm = DateTime.UtcNow;

        // Organiza os preços recebidos por categoria
        var precosRecebidos = request.Precos.ToDictionary(
            p => p.VehicleCategory
        );

        // Atualiza ou remove os preços existentes
        foreach (var precoExistente in service.Precos.ToList())
        {
            if (precosRecebidos.TryGetValue(
                precoExistente.VehicleCategory,
                out var precoRecebido))
            {
                precoExistente.Price = precoRecebido.Price;

                // Categoria já processada
                precosRecebidos.Remove(precoExistente.VehicleCategory);
            }
            else
            {
                // Categoria não enviada: remove o preço
                _context.ServicePrices.Remove(precoExistente);
            }
        }

        // Adiciona os preços das categorias novas
        foreach (var precoNovo in precosRecebidos.Values)
        {
            service.Precos.Add(new ServicePrice
            {
                ServiceTypeId = service.Id,
                VehicleCategory = precoNovo.VehicleCategory,
                Price = precoNovo.Price
            });
        }

        // Persiste as alterações
        await _context.SaveChangesAsync();

        return MapToResponse(service);
    }


    public async Task DeleteAsync(Guid donoId, Guid serviceId)
    {
        var carWash = await GetCarWashAsync(donoId);

        var service = await _context.ServiceTypes
            .FirstOrDefaultAsync(s =>
                s.Id == serviceId &&
                s.CarWashId == carWash.Id
            );

        if (service is null)
            throw new KeyNotFoundException("Serviço não encontrado.");

        var hasBookings = await _context.Bookings
            .AnyAsync(b => b.ServiceId == serviceId);

        if (hasBookings)
        {
            service.Status = ServiceStatusEnu.INATIVO;
            service.AtualizadoEm = DateTime.UtcNow;
        }
        else
        {
            _context.ServiceTypes.Remove(service);
        }

        await _context.SaveChangesAsync();
    }

    private async Task<CarWash> GetCarWashAsync(Guid donoId)
    {
        var carWash = await _context.CarWashes
            .FirstOrDefaultAsync(c => c.DonoId == donoId);

        if (carWash is null)
            throw new KeyNotFoundException(
                "Nenhum lava-jato encontrado para este proprietário."
            );

        return carWash;
    }

    private static void ValidateServiceData(
        string nome,
        TimeSpan duracao,
        List<ServicePriceRequest> precos)
    {
        if (string.IsNullOrWhiteSpace(nome))
            throw new ArgumentException("O nome é obrigatório.");

        if (nome.Trim().Length > 100)
            throw new ArgumentException("O nome deve ter no máximo 100 caracteres.");

        if (duracao <= TimeSpan.FromMinutes(0))
            throw new ArgumentException("A duração deve ser maior que zero.");

        if (precos is null || precos.Count == 0)
            throw new ArgumentException(
                "Informe pelo menos uma categoria com preço."
            );

        if (precos.Any(p => p.Price <= 0))
            throw new ArgumentException(
                "Todos os preços devem ser maiores que zero."
            );

        if (precos.Any(p => !Enum.IsDefined(p.VehicleCategory)))
            throw new ArgumentException("Categoria de veículo inválida.");

        if (precos.Select(p => p.VehicleCategory).Distinct().Count()
            != precos.Count)
        {
            throw new ArgumentException(
                "Não é permitido repetir categorias de veículos."
            );
        }
    }

    private async Task ValidateUniqueNameAsync(
        Guid carWashId,
        string nome,
        Guid? serviceId = null)
    {
        var normalizedName = nome.Trim().ToLower();

        var exists = await _context.ServiceTypes.AnyAsync(s =>
            s.CarWashId == carWashId &&
            s.Nome.ToLower() == normalizedName &&
            (serviceId == null || s.Id != serviceId)
        );

        if (exists)
            throw new InvalidOperationException(
                "Já existe um serviço com esse nome neste lava-jato."
            );
    }

    private static ServiceResponse MapToResponse(ServiceType service)
    {
        return new ServiceResponse
        {
            Id = service.Id,
            Nome = service.Nome,
            Descricao = service.Descricao,
            DuracaoMinutos = service.DuracaoMinutos,
            Status = service.Status,
            Precos = service.Precos.Select(p => new ServicePriceRequest
            {
                VehicleCategory = p.VehicleCategory,
                Price = p.Price
            }).ToList()
        };
    }
}