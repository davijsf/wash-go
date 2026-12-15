using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.CarWashes;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

/// <summary>Lava-jato do dono logado. O id do dono vem SEMPRE do token, nunca do corpo da requisição.</summary>
[ApiController]
[Route("api/carwashes/me")]
[Authorize(Roles = "DONO")]
public class MyCarWashController(ICarWashService carWashService) : ControllerBase
{
    /// <summary>404 quando o dono ainda não cadastrou o lava-jato.</summary>
    [HttpGet]
    public async Task<ActionResult<CarWashResponse>> Get()
    {
        var result = await carWashService.GetMineAsync(GetUserId());
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Cria ou atualiza (upsert) o lava-jato e os horários do dono.</summary>
    [HttpPut]
    public async Task<ActionResult<CarWashResponse>> Save(SaveCarWashRequest request)
        => Ok(await carWashService.SaveMineAsync(GetUserId(), request));

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var id)
            ? id
            : throw new UnauthorizedAccessException("Token inválido.");
    }
}
