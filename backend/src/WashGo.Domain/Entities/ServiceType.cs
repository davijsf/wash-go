namespace WashGo.Domain.Entities;

public class  ServiceType
{
    public int Id { get; set; }
    public int CarWashId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public TimeSpan Duracao { get; set; }

    // Preço por categoria de veículo
    public decimal PrecoPorCategoria { get; set; }
}