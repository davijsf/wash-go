using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Pix;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

/// <summary>Chave Pix de recebimento do lava-jato do dono logado.</summary>
[ApiController]
[Route("api/carwashes/me/pix")]
[Authorize(Roles = "DONO")]
public class OwnerPixController(IPixKeyService pix) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PixKeyResponse>> Get() => Ok(await pix.GetAsync(GetUserId()));

    [HttpPut]
    public async Task<ActionResult<PixKeyResponse>> Save(SavePixKeyRequest request)
        => Ok(await pix.SaveAsync(GetUserId(), request));

    private Guid GetUserId()
    {
        var sub = User.FindFirstValue("sub");
        return Guid.TryParse(sub, out var id) ? id : throw new UnauthorizedAccessException("Token inválido.");
    }
}
