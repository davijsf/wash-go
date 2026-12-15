namespace WashGo.Domain.Entities;

public class CarWash
{
    public Guid Id { get; set; }

    /// <summary>Id do usuário (DONO) proprietário. Um lava-jato por conta.</summary>
    public Guid DonoId { get; set; }

    public string Nome { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public string Telefone { get; set; } = string.Empty;

    public string Rua { get; set; } = string.Empty;
    public string Numero { get; set; } = string.Empty;
    public string Bairro { get; set; } = string.Empty;
    public string Cidade { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public string? Cep { get; set; }

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public DateTime? AtualizadoEm{ get; set; }

    public List<BusinessHours> Horarios { get; set; } = [];
    public List<ServiceType> Servicos { get; set; } = [];

   
}