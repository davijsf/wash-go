namespace WashGo.Application.DTOs.Bookings;

public class AvailabilityResponse
{
    public DateOnly Data { get; set; }
    public int DuracaoMinutos { get; set; }
    public List<SlotDto> Horarios { get; set; } = [];
}
