namespace WashGo.Domain.Entities;

/// <summary>Funcionamento em um dia da semana (um intervalo por dia). Dia sem registro = fechado.</summary>
public class BusinessHours
{
    public Guid Id { get; set; }
    public Guid CarWashId { get; set; }
    public DayOfWeek DiaDaSemana { get; set; }
    public TimeOnly HorarioAbertura { get; set; }
    public TimeOnly HorarioFechamento { get; set; }
}