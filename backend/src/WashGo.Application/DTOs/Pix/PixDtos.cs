using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Application.DTOs.Pix;

public class SavePixKeyRequest
{
    public PixKeyTypeEnu Tipo { get; set; }

    [Required(ErrorMessage = "Informe a chave Pix.")]
    [StringLength(100)]
    public string Chave { get; set; } = string.Empty;
}

/// <summary>Chave do dono (visão do dono: devolve a chave inteira para ele conferir).</summary>
public class PixKeyResponse
{
    public bool Configurada { get; set; }
    public PixKeyTypeEnu? Tipo { get; set; }
    public string? Chave { get; set; }
}

/// <summary>O que o cliente vê para pagar um agendamento aceito.</summary>
public class PixTransferResponse
{
    public Guid BookingId { get; set; }
    public decimal Valor { get; set; }
    public string Beneficiario { get; set; } = string.Empty;

    /// <summary>Chave parcialmente oculta, só para o cliente conferir.</summary>
    public string ChaveMascarada { get; set; } = string.Empty;

    /// <summary>Pix copia e cola (contém chave, valor e identificador).</summary>
    public string CopiaECola { get; set; } = string.Empty;

    public bool PagamentoInformado { get; set; }
}
