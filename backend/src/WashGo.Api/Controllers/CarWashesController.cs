using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/carwashes")]
[Authorize(Roles = "CLIENTE")]
public class CarWashesController(ICarWashService carWashService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var carWashes = await carWashService.GetAllAsync();
        return Ok(carWashes);
    }
}
