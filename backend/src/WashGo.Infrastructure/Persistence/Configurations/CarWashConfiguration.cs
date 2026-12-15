using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WashGo.Domain.Entities;

namespace WashGo.Infrastructure.Persistence.Configurations;

public class CarWashConfiguration : IEntityTypeConfiguration<CarWash>
{
    public void Configure(EntityTypeBuilder<CarWash> b)
    {
        b.HasKey(c => c.Id);

        b.Property(c => c.Nome).IsRequired().HasMaxLength(120);
        b.Property(c => c.Descricao).HasMaxLength(1000);
        b.Property(c => c.Telefone).HasMaxLength(20);
        b.Property(c => c.Rua).IsRequired().HasMaxLength(150);
        b.Property(c => c.Numero).IsRequired().HasMaxLength(20);
        b.Property(c => c.Bairro).IsRequired().HasMaxLength(100);
        b.Property(c => c.Cidade).IsRequired().HasMaxLength(100);
        b.Property(c => c.Estado).IsRequired().HasMaxLength(2);
        b.Property(c => c.Cep).HasMaxLength(8);

        // Um lava-jato por conta de dono. O índice único também protege contra
        // dois cadastros simultâneos.
        b.HasIndex(c => c.DonoId).IsUnique();

        // Futura busca por cidade
        b.HasIndex(c => new { c.Estado, c.Cidade });

        b.HasOne<User>()
            .WithMany()
            .HasForeignKey(c => c.DonoId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasMany(c => c.Horarios)
            .WithOne()
            .HasForeignKey(h => h.CarWashId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
