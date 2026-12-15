using System.ComponentModel.DataAnnotations;

namespace WashGo.Application.DTOs.CarWashes;

public class SaveCarWashRequest
{
    [Required(ErrorMessage = "Informe o nome do lava-jato.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "O nome deve ter entre 2 e 120 caracteres.")]
    public string Nome { get; set; } = string.Empty;

    [StringLength(1000, ErrorMessage = "A descrição deve ter no máximo 1000 caracteres.")]
    public string? Descricao { get; set; }

    [StringLength(20, ErrorMessage = "Telefone muito longo.")]
    public string? Telefone { get; set; }

    [Required(ErrorMessage = "Informe a rua.")]
    [StringLength(150)]
    public string Rua { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o número.")]
    [StringLength(20)]
    public string Numero { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o bairro.")]
    [StringLength(100)]
    public string Bairro { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe a cidade.")]
    [StringLength(100)]
    public string Cidade { get; set; } = string.Empty;

    [Required(ErrorMessage = "Informe o estado.")]
    [RegularExpression(@"^[A-Za-z]{2}$", ErrorMessage = "Estado deve ser a sigla com 2 letras (ex.: SP).")]
    public string Estado { get; set; } = string.Empty;

    [StringLength(9, ErrorMessage = "CEP inválido.")]
    public string? Cep { get; set; }

    /// <summary>Só os dias em que abre. Dia que não vier na lista fica fechado.</summary>
    [MaxLength(7, ErrorMessage = "No máximo 7 dias.")]
    public List<BusinessHoursDto> Horarios { get; set; } = [];
}
