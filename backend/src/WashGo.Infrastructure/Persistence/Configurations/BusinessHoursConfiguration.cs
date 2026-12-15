using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using WashGo.Domain.Entities;

namespace WashGo.Infrastructure.Persistence.Configurations;

public class BusinessHoursConfiguration : IEntityTypeConfiguration<BusinessHours>
{
    public void Configure(EntityTypeBuilder<BusinessHours> b)
    {
        b.HasKey(h => h.Id);

        // Um intervalo por dia da semana em cada lava-jato
        b.HasIndex(h => new { h.CarWashId, h.DiaDaSemana }).IsUnique();

        // O banco também recusa horário de fechamento antes da abertura
        b.ToTable(t => t.HasCheckConstraint("CK_Horarios_Intervalo", "\"HorarioAbertura\" < \"HorarioFechamento\""));
    }
}
