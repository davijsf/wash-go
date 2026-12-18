
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WashGo.Domain.Entities;

namespace WashGo.Infrastructure.Persistence.Configurations;

public class ServiceTypeConfiguration : IEntityTypeConfiguration<ServiceType>
{
    public void Configure(EntityTypeBuilder<ServiceType> builder)
    {
        builder.Property(p => p.Id).ValueGeneratedNever();
        
        builder.ToTable("ServiceTypes");

        builder.HasKey(s => s.Id);

        builder.Property(s => s.Nome)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(s => s.Descricao)
            .HasMaxLength(500);

        builder.Property(s => s.DuracaoMinutos)
            .IsRequired();

        builder.Property(s => s.Status)
            .IsRequired();

        builder.Property(s => s.CriadoEm)
            .IsRequired();

        builder.HasOne(s => s.CarWash)
            .WithMany(c => c.Servicos)
            .HasForeignKey(s => s.CarWashId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(s => new { s.CarWashId, s.Nome })
            .IsUnique();
    }
}
