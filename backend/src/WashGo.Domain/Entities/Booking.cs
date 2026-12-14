// Entidade de agendamento
using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Domain.Entities;

public class Booking
{
    public int Id { get; set; }
    public int ClientId { get; set; }
    public int CarWashId { get; set; }
    public int ServiceId { get; set; }
    public int VehicleId { get; set; }
    
    [Required]
    public TimeOnly DataHora { get; set; }
    [Required]
    public BookingStatusEnu Status { get; set; }
}