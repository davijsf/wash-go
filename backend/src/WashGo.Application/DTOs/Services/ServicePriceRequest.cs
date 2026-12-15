using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Services;

public class ServicePriceRequest
{
    public VehicleCategoryEnu VehicleCategory { get; set; }
    public decimal Price { get; set; }
}