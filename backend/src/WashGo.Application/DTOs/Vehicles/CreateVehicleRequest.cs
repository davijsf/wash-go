using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Vehicles;

public class CreateVehicleRequest
{
    [Required]
    [MaxLength(50)]
    public string Brand { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Model { get; set; } = string.Empty;

    [Range(1900, 2100)]
    public int Year { get; set; }

    [Required]
    public VehicleCategoryEnu Category { get; set; }

    [MaxLength(30)]
    public string? Color { get; set; }
}
