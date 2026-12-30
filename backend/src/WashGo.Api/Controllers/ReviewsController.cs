using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Reviews;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/reviews")]
[Authorize]
public class ReviewsController(IReviewService reviewService) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue("sub")!);

    /// <summary>Cliente avalia um agendamento concluído.</summary>
    [HttpPost]
    [Authorize(Roles = "CLIENTE")]
    public async Task<ActionResult<ReviewResponse>> Create(SaveReviewRequest request)
        => Ok(await reviewService.CreateAsync(UserId, request));

    /// <summary>Cliente edita a própria avaliação (até 7 dias depois de criar).</summary>
    [HttpPut("{id:guid}")]
    [Authorize(Roles = "CLIENTE")]
    public async Task<ActionResult<ReviewResponse>> Update(Guid id, SaveReviewRequest request)
        => Ok(await reviewService.UpdateAsync(UserId, id, request));

    [HttpGet("me")]
    [Authorize(Roles = "CLIENTE")]
    public async Task<ActionResult<List<ReviewResponse>>> Mine()
        => Ok(await reviewService.GetMineAsync(UserId));

    /// <summary>Avaliações públicas de um lava-jato.</summary>
    [HttpGet("carwash/{carWashId:guid}")]
    public async Task<ActionResult<CarWashReviewsResponse>> ForCarWash(Guid carWashId)
        => Ok(await reviewService.GetForCarWashAsync(carWashId));
}
