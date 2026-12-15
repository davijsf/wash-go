namespace WashGo.Domain.Entities;

using WashGo.Domain.Enums;

public class ServicePrice
{
    public Guid Id { get; set; }

    public Guid ServiceTypeId { get; set; }
    public ServiceType ServiceType { get; set; } = null!;

    public VehicleCategoryEnu VehicleCategory { get; set; }

    public decimal Price { get; set; }
}