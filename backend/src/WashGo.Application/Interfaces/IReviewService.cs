using WashGo.Application.DTOs.Reviews;

namespace WashGo.Application.Interfaces;

public interface IReviewService
{
    Task<ReviewResponse> CreateAsync(Guid clientId, SaveReviewRequest request);
    Task<ReviewResponse> UpdateAsync(Guid clientId, Guid reviewId, SaveReviewRequest request);
    Task<List<ReviewResponse>> GetMineAsync(Guid clientId);
    Task<CarWashReviewsResponse> GetForCarWashAsync(Guid carWashId);
    Task<CarWashReviewsResponse> GetForOwnerAsync(Guid donoId);
}
