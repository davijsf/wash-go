using WashGo.Application.DTOs.Fipe;

namespace WashGo.Application.Interfaces;

public interface IFipeService
{
    /// <param name="type">"cars" ou "motorcycles"</param>
    Task<List<FipeItem>> GetBrandsAsync(string type);
    Task<List<FipeItem>> GetModelsAsync(string type, string brandId);
    Task<List<FipeItem>> GetYearsAsync(string type, string brandId, string modelId);
}
