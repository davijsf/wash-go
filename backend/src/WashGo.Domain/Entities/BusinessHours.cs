namespace WashGo.Domain.Entities;

public class BusinessHours
{
    public int Id { get; set; }
    public int CarWashId { get; set; }
    public DayOfWeek DiaDaSemana { get; set; }
    public TimeOnly HorarioAbertura { get; set; }
    public TimeOnly HorarioFechamento { get; set; }
}