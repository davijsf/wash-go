using WashGo.Application.DTOs.Pix;

namespace WashGo.Application.Interfaces;

public interface IPixKeyService
{
    Task<PixKeyResponse> GetAsync(Guid donoId);
    Task<PixKeyResponse> SaveAsync(Guid donoId, SavePixKeyRequest request);
}
