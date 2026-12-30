namespace WashGo.Domain.Entities;

/// <summary>Avaliação de um atendimento concluído. Uma por agendamento.</summary>
public class Review
{
    public Guid Id { get; set; }

    public Guid BookingId { get; set; }
    public Booking Booking { get; set; } = null!;

    public Guid CarWashId { get; set; }
    public CarWash CarWash { get; set; } = null!;

    public Guid ClientId { get; set; }
    public User Client { get; set; } = null!;

    /// <summary>1 a 5.</summary>
    public int Nota { get; set; }
    public string? Comentario { get; set; }

    public DateTime CriadoEm { get; set; } = DateTime.UtcNow;
    public DateTime? AtualizadoEm { get; set; }
}
