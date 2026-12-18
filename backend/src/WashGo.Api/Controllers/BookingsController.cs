using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Bookings;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/bookings")]
[Authorize(Roles = "CLIENTE")]
public class BookingsController(IBookingService bookingService) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Create(CreateBookingRequest request)
    {
        var result = await bookingService.CreateAsync(GetUserId(), request);
        return CreatedAtAction(nameof(GetMine), result);
    }

    [HttpGet("me")]
    public async Task<IActionResult> GetMine()
        => Ok(await bookingService.GetClientBookingsAsync(GetUserId()));

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var id)
            ? id
            : throw new UnauthorizedAccessException("Token inválido.");
    }
}
