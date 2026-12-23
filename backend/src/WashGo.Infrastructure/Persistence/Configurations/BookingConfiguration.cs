using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WashGo.Domain.Entities;

namespace WashGo.Infrastructure.Persistence.Configurations;

public class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.ToTable("Bookings");

        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).ValueGeneratedNever(); // o service sempre define o Id

        builder.HasOne(b => b.Client).WithMany().HasForeignKey(b => b.ClientId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(b => b.CarWash).WithMany().HasForeignKey(b => b.CarWashId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(b => b.Service).WithMany().HasForeignKey(b => b.ServiceId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(b => b.Vehicle).WithMany().HasForeignKey(b => b.VehicleId).OnDelete(DeleteBehavior.Restrict);

        builder.Property(b => b.Status).IsRequired();
        builder.Property(b => b.DataHora).IsRequired();
        builder.Property(b => b.Valor).HasPrecision(10, 2);

        // Agenda do lava-jato e "meus agendamentos"
        builder.HasIndex(b => new { b.CarWashId, b.DataHora });
        builder.HasIndex(b => new { b.ClientId, b.DataHora });
    }
}
