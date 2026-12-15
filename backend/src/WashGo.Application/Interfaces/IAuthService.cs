using WashGo.Application.DTOs.Auth;

namespace WashGo.Application.Interfaces;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request);
    Task<AuthResponse> LoginAsync(LoginRequest request);
    Task<MeResponse> GetMeAsync(Guid userId);
}