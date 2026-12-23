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

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var id) ? id : throw new UnauthorizedAccessException("Token inválido.");
    }
}
