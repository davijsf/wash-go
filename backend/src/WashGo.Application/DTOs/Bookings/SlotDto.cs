namespace WashGo.Application.DTOs.Bookings;

public class SlotDto
{
    /// <summary>Início com offset local (ex.: 2026-12-21T07:30:00-03:00). Devolva exatamente isto em CreateBookingRequest.DataHora.</summary>
    public DateTimeOffset Inicio { get; set; }

    /// <summary>"07:30"</summary>
    public string Hora { get; set; } = string.Empty;
}

