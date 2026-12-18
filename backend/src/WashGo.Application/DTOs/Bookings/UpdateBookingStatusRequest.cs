using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Bookings;

public class UpdateBookingStatusRequest
{
    [Required]
    public BookingStatusEnu Status { get; set; }
}
