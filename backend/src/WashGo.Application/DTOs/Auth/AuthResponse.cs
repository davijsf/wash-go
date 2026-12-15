using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Auth;

public class AuthResponse
{
    public Guid Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public UserTypeEnu TipoUsuario { get; set; }
    public string Token { get; set; } = string.Empty;
}
