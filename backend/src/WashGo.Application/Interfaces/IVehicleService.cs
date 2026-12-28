using WashGo.Application.DTOs.Vehicles;

namespace WashGo.Application.Interfaces;

public interface IVehicleService
{
    Task<List<VehicleResponse>> GetMineAsync(Guid userId);
    Task<VehicleResponse> CreateAsync(Guid userId, CreateVehicleRequest request);
    Task DeleteAsync(Guid userId, int vehicleId);
}
