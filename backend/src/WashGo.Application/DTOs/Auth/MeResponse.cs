using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Auth;

public class MeResponse
{
    // Se o Id da sua entidade User for int (e não Guid), troque o tipo aqui.
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public UserTypeEnu TipoUsuario { get; set; }
}
