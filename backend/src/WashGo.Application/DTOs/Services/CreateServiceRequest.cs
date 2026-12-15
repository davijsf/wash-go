namespace WashGo.Application.DTOs.Services;

public class CreateServiceRequest
{
    public string Nome { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public TimeSpan DuracaoMinutos { get; set; }

    public List<ServicePriceRequest> Precos { get; set; } = [];
}