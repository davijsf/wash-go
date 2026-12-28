using System.ComponentModel.DataAnnotations;
using System.Runtime.InteropServices;
using WashGo.Domain.Enums;

namespace WashGo.Domain.Entities;

public class Vehicle 
{
    public int Id { get; set; }
    public Guid UserId { get; set; }

    [Required]
    [MaxLength(50)]
    public string Brand { get; set; } = string.Empty; // Marca do carro

    [Required]
    [MaxLength(50)]
    public string Model { get; set; } = string.Empty; // Modelo (ex: "Corolla XEi 2.0")

    public int Year { get; set; }

    [Required]
    public VehicleCategoryEnu Category { get; set; } // Hatch, Sedan, SUV ...

    [MaxLength(30)]
    public string? Color { get; set; }

    public bool IsDeleted { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
}