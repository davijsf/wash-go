using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WashGo.Application.DTOs.Reviews;
using WashGo.Application.Interfaces;

namespace WashGo.Api.Controllers;

[ApiController]
[Route("api/carwashes/me/reviews")]
[Authorize(Roles = "DONO")]
public class OwnerReviewsController(IReviewService reviewService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<CarWashReviewsResponse>> Get()
        => Ok(await reviewService.GetForOwnerAsync(Guid.Parse(User.FindFirstValue("sub")!)));
}
