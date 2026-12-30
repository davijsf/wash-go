using WashGo.Application.DTOs.CarWashes;

namespace WashGo.Application.Interfaces;

public interface ICarWashService
{
    /// <summary>Lava-jato do dono, ou null se ele ainda não cadastrou.</summary>
    Task<CarWashResponse?> GetMineAsync(Guid donoId);

    /// <summary>Cria o lava-jato do dono (se não existir) ou atualiza o existente, incluindo os horários.</summary>
    Task<CarWashResponse> SaveMineAsync(Guid donoId, SaveCarWashRequest request);

    /// <summary>
    /// Lista os lava-jatos (com nota média e preço mínimo).
    /// Filtros opcionais: estado, cidade. ordenarPor = "nota" ordena pelos mais bem avaliados
    /// (e só devolve quem já tem avaliação). limite: 1 a 50.
    /// </summary>
    Task<List<PublicCarWashResponse>> GetAllAsync(string? estado = null, string? cidade = null, string? ordenarPor = null, int? limite = null);
}
