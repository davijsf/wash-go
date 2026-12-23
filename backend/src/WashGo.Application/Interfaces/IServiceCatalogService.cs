using WashGo.Application.DTOs.Services;

namespace WashGo.Application.Interfaces;

public interface IServiceCatalogService
{
    Task<List<ServiceResponse>> GetAvailableAsync(Guid carWashId);
}
