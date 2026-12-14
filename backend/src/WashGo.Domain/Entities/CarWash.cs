using NetTopologySuite.Geometries;

namespace WashGo.Domain.Entities;

public class CarWash
{
    public int Id { get; set; }
    public int OwnerId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Descricao { get; set; } = string.Empty;
    public string Endereco { get; set; } = string.Empty;
    public string Cidade { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public Point? Latitude { get; set; }
    public Point? Longitude { get; set; }
}