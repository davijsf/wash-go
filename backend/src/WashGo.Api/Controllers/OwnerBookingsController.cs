using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Bookings;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

/// <summary>Agenda do lava-jato do dono logado.</summary>
[ApiController]
[Route("api/carwashes/me/bookings")]
[Authorize(Roles = "DONO")]
public class OwnerBookingsController(IBookingService bookingService) : ControllerBase
{
    /// <summary>GET /api/carwashes/me/bookings?data=2026-12-28 (data opcional)</summary>
    [HttpGet]
    public async Task<ActionResult<List<BookingResponse>>> List([FromQuery] DateOnly? data)
        => Ok(await bookingService.GetCarWashBookingsAsync(GetUserId(), data));

    /// <summary>PATCH /api/carwashes/me/bookings/{id}/status  { "status": "Accepted" }</summary>
    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<BookingResponse>> UpdateStatus(Guid id, UpdateBookingStatusRequest request)
        => Ok(await bookingService.UpdateStatusAsync(GetUserId(), id, request.Status));

    /// <summary>Dono confirma que o Pix caiu na conta dele: o agendamento vira Pago.</summary>
    [HttpPost("{id:guid}/confirm-payment")]
    public async Task<ActionResult<BookingResponse>> ConfirmPayment(Guid id)
        => Ok(await bookingService.ConfirmPaymentAsync(GetUserId(), id));

    /// <summary>Dono não encontrou o pagamento: limpa o aviso do cliente.</summary>
    [HttpPost("{id:guid}/deny-payment")]
    public async Task<ActionResult<BookingResponse>> DenyPayment(Guid id)
        => Ok(await bookingService.DenyPaymentAsync(GetUserId(), id));

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var id) ? id : throw new UnauthorizedAccessException("Token inválido.");
    }
}
