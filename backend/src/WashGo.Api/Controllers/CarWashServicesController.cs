
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/carwashes/{carWashId:guid}/services")]
[Authorize(Roles = "CLIENTE")]
public class CarWashServicesController(
    IServiceCatalogService serviceCatalogService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAvailable(Guid carWashId)
    {
        var services = await serviceCatalogService.GetAvailableAsync(carWashId);
        return Ok(services);
    }
}
