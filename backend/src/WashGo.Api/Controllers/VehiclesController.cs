using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Vehicles;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/vehicles")]
[Authorize(Roles = "CLIENTE")]
public class VehiclesController(IVehicleService vehicleService) : ControllerBase
{
    [HttpGet("me")]
    public async Task<IActionResult> GetMine()
    {
        return Ok(await vehicleService.GetMineAsync(GetUserId()));
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateVehicleRequest request)
    {
        var vehicle = await vehicleService.CreateAsync(GetUserId(), request);

        return CreatedAtAction(nameof(GetMine), vehicle);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        await vehicleService.DeleteAsync(GetUserId(), id);
        return NoContent();
    }


    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");

        return Guid.TryParse(sub, out var id)
            ? id
            : throw new UnauthorizedAccessException("Token inválido.");
    }
}
