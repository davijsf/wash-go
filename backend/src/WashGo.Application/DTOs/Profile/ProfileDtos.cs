namespace WashGo.Application.DTOs.Profile;

public class UpdateProfileRequest
{
    public string Nome { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public string? Cidade { get; set; }
    /// <summary>UF com 2 letras.</summary>
    public string? Estado { get; set; }
}

public class ProfileResponse
{
    public Guid Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Telefone { get; set; }
    public string? Cidade { get; set; }
    public string? Estado { get; set; }
}
