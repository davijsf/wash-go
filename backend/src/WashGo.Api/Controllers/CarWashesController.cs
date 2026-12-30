using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/carwashes")]
[Authorize(Roles = "CLIENTE")]
public class CarWashesController(ICarWashService carWashService) : ControllerBase
{
    /// <summary>GET /api/carwashes?estado=SP&amp;cidade=Campinas&amp;ordenarPor=nota&amp;limite=4</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? estado, [FromQuery] string? cidade,
        [FromQuery] string? ordenarPor, [FromQuery] int? limite)
        => Ok(await carWashService.GetAllAsync(estado, cidade, ordenarPor, limite));
}
