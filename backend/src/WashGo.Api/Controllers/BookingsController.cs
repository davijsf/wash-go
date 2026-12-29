using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Bookings;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

/// <summary>Agendamentos do cliente logado.</summary>
[ApiController]
[Route("api/bookings")]
[Authorize(Roles = "CLIENTE")]
public class BookingsController(IBookingService bookingService) : ControllerBase
{
    /// <summary>Horários livres. Ex.: GET /api/bookings/availability?carWashId=...&serviceId=...&date=2026-12-28</summary>
    [HttpGet("availability")]
    public async Task<ActionResult<AvailabilityResponse>> Availability(
        [FromQuery] Guid carWashId, [FromQuery] Guid serviceId, [FromQuery] DateOnly date)
        => Ok(await bookingService.GetAvailabilityAsync(carWashId, serviceId, date));

    [HttpPost]
    public async Task<IActionResult> Create(CreateBookingRequest request)
    {
        var result = await bookingService.CreateAsync(GetUserId(), request);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetMine()
        => Ok(await bookingService.GetClientBookingsAsync(GetUserId()));

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<BookingResponse>> Cancel(Guid id)
        => Ok(await bookingService.CancelAsClientAsync(GetUserId(), id));

    /// <summary>Pix copia e cola para pagar o agendamento aceito (direto na chave do lava-jato).</summary>
    [HttpGet("{id:guid}/pix")]
    public async Task<ActionResult<WashGo.Application.DTOs.Pix.PixTransferResponse>> Pix(Guid id)
        => Ok(await bookingService.GetPixTransferAsync(GetUserId(), id));

    /// <summary>"Já paguei": avisa o lava-jato, que confirma o recebimento.</summary>
    [HttpPost("{id:guid}/payment-informed")]
    public async Task<ActionResult<BookingResponse>> PaymentInformed(Guid id)
        => Ok(await bookingService.InformPaymentAsync(GetUserId(), id));

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var id) ? id : throw new UnauthorizedAccessException("Token inválido.");
    }
}
