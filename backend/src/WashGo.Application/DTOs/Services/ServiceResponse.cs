namespace WashGo.Application.DTOs.Services;
using WashGo.Domain.Enums;

public class ServiceResponse
{
    public Guid Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public TimeSpan DuracaoMinutos { get; set; }
    public ServiceStatusEnu Status { get; set; }

    public List<ServicePriceRequest> Precos { get; set; } = [];
}