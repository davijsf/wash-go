using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Fipe;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

/// <summary>Marcas, modelos e anos de veículos (tabela FIPE) para o cadastro de veículos.</summary>
[ApiController]
[Route("api/fipe/{type}")]
[Authorize]
public class FipeController(IFipeService fipe) : ControllerBase
{
    [HttpGet("brands")]
    public async Task<ActionResult<List<FipeItem>>> Brands(string type)
        => Ok(await fipe.GetBrandsAsync(type));

    [HttpGet("brands/{brandId}/models")]
    public async Task<ActionResult<List<FipeItem>>> Models(string type, string brandId)
        => Ok(await fipe.GetModelsAsync(type, brandId));

    [HttpGet("brands/{brandId}/models/{modelId}/years")]
    public async Task<ActionResult<List<FipeItem>>> Years(string type, string brandId, string modelId)
        => Ok(await fipe.GetYearsAsync(type, brandId, modelId));
}
