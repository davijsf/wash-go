using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Auth;

public class MeResponse
{
    public Guid Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public UserTypeEnu TipoUsuario { get; set; }
    public string? Cidade { get; set; }
    public string? Estado { get; set; }
}
