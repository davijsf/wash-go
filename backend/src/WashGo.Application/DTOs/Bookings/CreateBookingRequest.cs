using System.ComponentModel.DataAnnotations;

namespace WashGo.Application.DTOs.Bookings;

public class CreateBookingRequest
{
    [Required]
    public Guid CarWashId { get; set; }

    [Required]
    public Guid ServiceId { get; set; }

    [Required]
    public int VehicleId { get; set; }

    // Enviar com offset local, por exemplo: 2026-12-20T14:00:00-03:00.
    [Required]
    public DateTimeOffset DataHora { get; set; }
}
