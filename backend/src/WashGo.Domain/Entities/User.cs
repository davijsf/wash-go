namespace WashGo.Domain.Entities;

using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

public class User {
    public Guid Id { get; set; }

    [Required]
    [MaxLength(80)]
    public string Nome { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(255)]
    public string SenhaHash { get; set; } = string.Empty;

    public string Telefone { get; set; } = string.Empty;
    public string? Foto { get; set; } = string.Empty;
    public UserTypeEnu TipoUsuario { get; set; }

    public string ? Cidade { get; set; }
    public string ? Estado { get; set; }
}