using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Bookings;

public class BookingResponse
{
    public Guid Id { get; set; }
    public Guid CarWashId { get; set; }
    public string CarWashNome { get; set; } = string.Empty;
    public Guid ServiceId { get; set; }
    public string ServicoNome { get; set; } = string.Empty;
    public int VehicleId { get; set; }
    public string Veiculo { get; set; } = string.Empty;
    public VehicleCategoryEnu CategoriaVeiculo { get; set; }
    public DateTimeOffset DataHora { get; set; }
    public TimeSpan DuracaoMinutos { get; set; }
    public decimal Valor { get; set; }
    public BookingStatusEnu Status { get; set; }
    public Guid ClientId { get; set; }
    public string ClienteNome { get; set; } = string.Empty;
    public bool PagamentoInformado { get; set; }
    public Guid? AvaliacaoId { get; set; }
    public int? AvaliacaoNota { get; set; }
}
