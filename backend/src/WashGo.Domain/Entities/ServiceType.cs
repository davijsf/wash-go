namespace WashGo.Domain.Entities;
using WashGo.Domain.Enums;

public class ServiceType
{
    public Guid Id { get; set; }
    public Guid CarWashId { get; set; }
    public CarWash CarWash { get; set; } = null!;

    public string Nome { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;

    public TimeSpan DuracaoMinutos { get; set; }

    // Status do serviço: ativo/inativo
    public ServiceStatusEnu Status { get; set; } = ServiceStatusEnu.INATIVO;

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public DateTime? AtualizadoEm { get; set; }

    public List<ServicePrice> Precos { get; set; } = [];
}