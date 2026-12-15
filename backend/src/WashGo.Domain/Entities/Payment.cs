using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Domain.Entities;

public class Payment
{
    public int Id { get; set; }

    // Relacionamento 1 para 1 (ou 1 para N se permitir gerar novo Pix após expirar)
    public Guid BookingId { get; set; }
    public Booking Booking { get; set; } = null!;

    [Column(TypeName = "decimal(18,2)")]
    public decimal ValorPix { get; set; }

    [Required]
    [MaxLength(500)]
    public string QrCode { get; set; } = string.Empty;

    [MaxLength(100)]
    public string ? ExternalTransactionId { get; set; }

    public PaymentStatusEnu Status { get; set; } = PaymentStatusEnu.Pending;

     // Anulável (DateTime?), pois só é preenchido quando o pagamento é confirmado
    public DateTime? PaidAt { get; set; } // PagoEm
}