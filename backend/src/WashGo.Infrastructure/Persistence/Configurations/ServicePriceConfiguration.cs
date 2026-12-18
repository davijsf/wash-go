
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WashGo.Domain.Entities;

namespace WashGo.Infrastructure.Persistence.Configurations;

public class ServicePriceConfiguration : IEntityTypeConfiguration<ServicePrice>
{
    public void Configure(EntityTypeBuilder<ServicePrice> builder)
    {
        builder.Property(p => p.Id).ValueGeneratedNever();
        
        builder.ToTable("ServicePrices");

        builder.HasKey(p => p.Id);

        builder.Property(p => p.VehicleCategory)
            .IsRequired();

        builder.Property(p => p.Price)
            .HasPrecision(10, 2)
            .IsRequired();

        builder.HasOne(p => p.ServiceType)
            .WithMany(s => s.Precos)
            .HasForeignKey(p => p.ServiceTypeId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(p => new { p.ServiceTypeId, p.VehicleCategory })
            .IsUnique();
    }
}
