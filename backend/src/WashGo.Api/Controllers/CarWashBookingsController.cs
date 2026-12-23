
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Bookings;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/bookings/carwash")]
[Authorize(Roles = "DONO")]
public class CarWashBookingsController(IBookingService bookingService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetBookings([FromQuery] DateOnly? data = null)
    {
        var bookings = await bookingService.GetCarWashBookingsAsync(
            GetUserId(),
            data
        );

        return Ok(bookings);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> UpdateStatus(
        Guid id,
        [FromBody] UpdateBookingStatusRequest request)
    {
        var booking = await bookingService.UpdateStatusAsync(
            GetUserId(),
            id,
            request.Status
        );

        return Ok(booking);
    }

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");

        return Guid.TryParse(sub, out var id)
            ? id
            : throw new UnauthorizedAccessException("Token inválido.");
    }
}
