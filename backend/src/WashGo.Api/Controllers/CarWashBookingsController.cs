
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.Interfaces;
using WashGo.Domain.Enums;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/carwashes/me/bookings")]
[Authorize(Roles = "DONO")]
public class CarWashBookingsController(IBookingService bookingService)
    : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetMine([FromQuery] DateOnly? data)
    {
        var donoId = GetUserId();

        var result = await bookingService.GetCarWashBookingsAsync(
            donoId,
            data
        );

        return Ok(result);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(
        Guid id,
        [FromBody] UpdateBookingStatusRequest request)
    {
        var donoId = GetUserId();

        var result = await bookingService.UpdateStatusAsync(
            donoId,
            id,
            request.Status
        );

        return Ok(result);
    }

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");

        return Guid.TryParse(sub, out var id)
            ? id
            : throw new UnauthorizedAccessException("Token inválido.");
    }
}

public class UpdateBookingStatusRequest
{
    public BookingStatusEnu Status { get; set; }
}
