using WashGo.Application.DTOs.Services;

namespace WashGo.Application.Interfaces;

public interface IServiceService
{
    Task<List<ServiceResponse>> GetAllAsync(Guid donoId);

    Task<ServiceResponse> CreateAsync(
        Guid donoId,
        CreateServiceRequest request
    );

    Task<ServiceResponse> UpdateAsync(
        Guid donoId,
        Guid serviceId,
        UpdateServiceRequest request
    );

    Task DeleteAsync(Guid donoId, Guid serviceId);
}