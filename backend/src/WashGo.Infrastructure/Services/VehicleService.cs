
using Microsoft.EntityFrameworkCore;
using WashGo.Application.DTOs.Vehicles;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class VehicleService(ApplicationDbContext context) : IVehicleService
{
    public async Task<List<VehicleResponse>> GetMineAsync(Guid userId)
    {
        return await context.Vehicles
            .AsNoTracking()
            .Where(v => v.UserId == userId)
            .OrderBy(v => v.Brand)
            .ThenBy(v => v.Model)
            .Select(v => Map(v))
            .ToListAsync();
    }

    public async Task<VehicleResponse> CreateAsync(
        Guid userId,
        CreateVehicleRequest request)
    {
        var brand = request.Brand.Trim();
        var model = request.Model.Trim();

        if (string.IsNullOrWhiteSpace(brand) ||
            string.IsNullOrWhiteSpace(model))
            throw new BadRequestException("Informe a marca e o modelo do veículo.");

        if (request.Year < 1900 || request.Year > DateTime.UtcNow.Year + 1)
            throw new BadRequestException("Ano do veículo inválido.");

        if (!Enum.IsDefined(request.Category))
            throw new BadRequestException("Categoria do veículo inválida.");

        var vehicle = new Vehicle
        {
            UserId = userId,
            Brand = brand,
            Model = model,
            Year = request.Year,
            Category = request.Category,
            Color = string.IsNullOrWhiteSpace(request.Color)
                ? null
                : request.Color.Trim()
        };

        context.Vehicles.Add(vehicle);
        await context.SaveChangesAsync();

        return Map(vehicle);
    }

    public async Task DeleteAsync(Guid userId, int vehicleId)
    {
        var vehicle = await context.Vehicles
            .FirstOrDefaultAsync(v => v.Id == vehicleId && v.UserId == userId)
            ?? throw new NotFoundException("Veículo não encontrado.");

        var activeStatuses = new[]
        {
            BookingStatusEnu.Pending,
            BookingStatusEnu.Accepted,
            BookingStatusEnu.Paid,
        };

        var hasActiveBookings = await context.Bookings
            .AnyAsync(b => b.VehicleId == vehicleId && activeStatuses.Contains(b.Status));

        if (hasActiveBookings)
            throw new ConflictException("Este veículo tem agendamentos ativos e não pode ser removido.");

        var hasHistory = await context.Bookings
            .AnyAsync(b => b.VehicleId == vehicleId);

        if (hasHistory)
        {
            // Requer propriedade/coluna (ex.: IsDeleted / DeletedAt) e filtro global no DbContext
            vehicle.IsDeleted = true;
            vehicle.DeletedAt = DateTimeOffset.UtcNow;
        }
        else
        {
            context.Vehicles.Remove(vehicle);
        }

        await context.SaveChangesAsync();
    }


    private static VehicleResponse Map(Vehicle v) => new()
    {
        Id = v.Id,
        Brand = v.Brand,
        Model = v.Model,
        Year = v.Year,
        Category = v.Category,
        Color = v.Color
    };
}
