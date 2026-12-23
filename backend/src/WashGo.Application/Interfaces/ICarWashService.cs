using WashGo.Application.DTOs.CarWashes;

namespace WashGo.Application.Interfaces;

public interface ICarWashService
{
    /// <summary>Lava-jato do dono, ou null se ele ainda não cadastrou.</summary>
    Task<CarWashResponse?> GetMineAsync(Guid donoId);

    /// <summary>Cria o lava-jato do dono (se não existir) ou atualiza o existente, incluindo os horários.</summary>
    Task<CarWashResponse> SaveMineAsync(Guid donoId, SaveCarWashRequest request);

    /// <summary>lista todos os lava-jatos cadastrados no sistema
    Task<List<PublicCarWashResponse>> GetAllAsync();
}
