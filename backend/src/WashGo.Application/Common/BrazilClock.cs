namespace WashGo.Application.Common;

/// <summary>
/// Horário do lava-jato = horário de Brasília (UTC-3 fixo; o Brasil não tem mais horário de verão).
/// O banco guarda UTC; as regras de funcionamento (abertura/fechamento) valem no horário local.
/// Outros fusos (Manaus, Acre): futuramente guardar um TimeZoneId no CarWash e trocar este helper.
/// </summary>
public static class BrazilClock
{
    public static readonly TimeSpan Offset = TimeSpan.FromHours(-3);

    public static DateTime ToUtc(DateOnly date, TimeOnly time)
        => DateTime.SpecifyKind(date.ToDateTime(time, DateTimeKind.Unspecified) - Offset, DateTimeKind.Utc);

    public static DateTime ToLocal(DateTime utc)
        => DateTime.SpecifyKind(DateTime.SpecifyKind(utc, DateTimeKind.Utc) + Offset, DateTimeKind.Unspecified);

    public static DateOnly ToLocalDate(DateTime utc) => DateOnly.FromDateTime(ToLocal(utc));

    /// <summary>Instante UTC com o offset -03:00 (para a API devolver "…T07:30:00-03:00").</summary>
    public static DateTimeOffset ToOffset(DateTime utc)
        => new DateTimeOffset(DateTime.SpecifyKind(utc, DateTimeKind.Utc)).ToOffset(Offset);
}
