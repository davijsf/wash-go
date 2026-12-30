namespace WashGo.Application.DTOs.CarWashes;

public class PublicCarWashResponse
{
    public Guid Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string Rua { get; set; } = string.Empty;
    public string Numero { get; set; } = string.Empty;
    public string Bairro { get; set; } = string.Empty;
    public string Cidade { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;

    /// <summary>Média das avaliações (0 quando ainda não há nenhuma).</summary>
    public double Nota { get; set; }
    public int TotalAvaliacoes { get; set; }
    /// <summary>Menor preço entre os serviços ativos (null se não houver).</summary>
    public decimal? PrecoMinimo { get; set; }
}
