using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Auth;

public class RegisterRequest
{
    [Required(ErrorMessage = "Informe o nome.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "O nome deve ter entre 2 e 120 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o e-mail.")]
    [EmailAddress(ErrorMessage = "E-mail inválido.")]
    [StringLength(200)]
    public string Email { get; set; } = string.Empty;

    // Máximo de 100 evita que alguém mande uma "senha" gigante só para gastar CPU no hash.
    [Required(ErrorMessage = "Informe a senha.")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "A senha deve ter entre 8 e 100 caracteres.")]
    public string Senha { get; set; } = string.Empty;

    [StringLength(20, ErrorMessage = "Telefone muito longo.")]
    public string? Telefone { get; set; }

    public UserTypeEnu TipoUsuario { get; set; }
}
