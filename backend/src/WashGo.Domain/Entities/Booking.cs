using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Domain.Entities;

public class Booking
{
    public Guid Id { get; set; }
    public Guid ClientId { get; set; }
    public Guid CarWashId { get; set; }
    public Guid ServiceId { get; set; }
    public int VehicleId { get; set; }

    [Required]
    public DateTime DataHora { get; set; } // UTC

    // Snapshot dos dados comerciais no momento da reserva.
    public TimeSpan DuracaoMinutos { get; set; }
    public decimal Valor { get; set; }

    [Required]
    public BookingStatusEnu Status { get; set; } = BookingStatusEnu.Pending;

    public User Client { get; set; } = null!;
    public ServiceType Service { get; set; } = null!;
    public CarWash CarWash { get; set; } = null!;
    public Vehicle Vehicle { get; set; } = null!;

    public DateTime? PagamentoInformadoEm { get; set; }
    public DateTime? PagoEm { get; set; }
}
