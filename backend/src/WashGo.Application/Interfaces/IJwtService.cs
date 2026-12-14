using WashGo.Domain.Entities;

namespace WashGo.Application.Interfaces;

public interface IJwtService
{
    string GenerateToken(User user);
}