using System.ComponentModel.DataAnnotations;

namespace WashGo.Application.DTOs.CarWashes;

public class BusinessHoursDto
{
    /// <summary>0 = domingo, 1 = segunda ... 6 = sábado.</summary>
    [Range(0, 6, ErrorMessage = "Dia da semana inválido.")]
    public int DiaSemana { get; set; }

    [Required(ErrorMessage = "Informe o horário de abertura.")]
    [RegularExpression(@"^([01]\d|2[0-3]):[0-5]\d$", ErrorMessage = "Horário inválido. Use o formato HH:mm.")]
    public string Abertura { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o horário de fechamento.")]
    [RegularExpression(@"^([01]\d|2[0-3]):[0-5]\d$", ErrorMessage = "Horário inválido. Use o formato HH:mm.")]
    public string Fechamento { get; set; } = string.Empty;
}
