using WashGo.Application.DTOs.Profile;

namespace WashGo.Application.Interfaces;

public interface IProfileService
{
    Task<ProfileResponse> GetAsync(Guid userId);
    Task<ProfileResponse> UpdateAsync(Guid userId, UpdateProfileRequest request);
}
