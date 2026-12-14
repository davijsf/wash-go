using System.ComponentModel.DataAnnotations;

namespace WashGo.Application.DTOs.Auth;

public class LoginRequest
{
    [Required(ErrorMessage = "Informe o e-mail.")]
    [StringLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a senha.")]
    [StringLength(100)]
    public string Senha { get; set; } = string.Empty;
}
