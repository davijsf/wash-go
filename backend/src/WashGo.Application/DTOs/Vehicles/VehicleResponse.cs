
using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Vehicles;

public class VehicleResponse
{
    public int Id { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public VehicleCategoryEnu Category { get; set; }
    public string? Color { get; set; }
}
