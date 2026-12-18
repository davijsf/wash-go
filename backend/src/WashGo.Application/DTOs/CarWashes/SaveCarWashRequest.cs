using System.ComponentModel.DataAnnotations;

namespace WashGo.Application.DTOs.CarWashes;

public class SaveCarWashRequest : IValidatableObject
{
    private static readonly HashSet<string> Ufs =
    [
        "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA",
        "PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"
    ];

    [Required(ErrorMessage = "Informe o nome do lava-jato.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "O nome deve ter entre 2 e 120 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [StringLength(1000, ErrorMessage = "A descrição deve ter no máximo 1000 caracteres.")]
    public string? Descricao { get; set; }

    [StringLength(20, ErrorMessage = "Telefone muito longo.")]
    public string? Telefone { get; set; }

    [Required(ErrorMessage = "Informe a rua.")]
    [StringLength(150, ErrorMessage = "A rua deve ter no máximo 150 caracteres.")]
    public string Rua { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o número.")]
    [StringLength(20, ErrorMessage = "O número deve ter no máximo 20 caracteres.")]
    public string Numero { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o bairro.")]
    [StringLength(100, ErrorMessage = "O bairro deve ter no máximo 100 caracteres.")]
    public string Bairro { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a cidade.")]
    [StringLength(100, ErrorMessage = "A cidade deve ter no máximo 100 caracteres.")]
    public string Cidade { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o estado.")]
    [RegularExpression(@"^[A-Za-z]{2}$", ErrorMessage = "Estado deve ser a sigla com 2 letras (ex.: SP).")]
    public string Estado { get; set; } = string.Empty;

    [StringLength(9, ErrorMessage = "CEP inválido.")]
    public string? Cep { get; set; }

    [MaxLength(7, ErrorMessage = "No máximo 7 dias.")]
    public List<BusinessHoursDto> Horarios { get; set; } = [];

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (!string.IsNullOrWhiteSpace(Estado) && !Ufs.Contains(Estado.Trim().ToUpperInvariant()))
            yield return new ValidationResult("Estado inválido.", [nameof(Estado)]);

        if (!string.IsNullOrWhiteSpace(Cep) && Cep.Count(char.IsDigit) != 8)
            yield return new ValidationResult("CEP deve ter 8 dígitos.", [nameof(Cep)]);

        if (!string.IsNullOrWhiteSpace(Telefone))
        {
            var n = Telefone.Count(char.IsDigit);
            if (n is not (10 or 11))
                yield return new ValidationResult("Telefone deve ter DDD + 8 ou 9 dígitos.", [nameof(Telefone)]);
        }

        if (Horarios.GroupBy(h => h.DiaSemana).Any(g => g.Count() > 1))
            yield return new ValidationResult("Há dias repetidos nos horários.", [nameof(Horarios)]);

        foreach (var (h, i) in Horarios.Select((h, i) => (h, i)))
        {
            if (TimeOnly.TryParseExact(h.Abertura, "HH:mm", out var a) &&
                TimeOnly.TryParseExact(h.Fechamento, "HH:mm", out var f) && a >= f)
                yield return new ValidationResult(
                    "O fechamento deve ser depois da abertura.", [$"{nameof(Horarios)}[{i}].{nameof(h.Fechamento)}"]);
        }
    }
}