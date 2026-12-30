namespace WashGo.Application.DTOs.Reviews;

public class SaveReviewRequest
{
    /// <summary>Obrigatório ao criar; ignorado ao editar.</summary>
    public Guid BookingId { get; set; }
    public int Nota { get; set; }
    public string? Comentario { get; set; }
}

public class ReviewResponse
{
    public Guid Id { get; set; }
    public Guid BookingId { get; set; }
    public Guid CarWashId { get; set; }
    public string CarWashNome { get; set; } = string.Empty;
    public string ServicoNome { get; set; } = string.Empty;
    /// <summary>Nome abreviado ("Maria S.") para proteger a privacidade.</summary>
    public string ClienteNome { get; set; } = string.Empty;
    public int Nota { get; set; }
    public string? Comentario { get; set; }
    public DateTimeOffset CriadoEm { get; set; }
    public DateTimeOffset? AtualizadoEm { get; set; }
    /// <summary>True enquanto a avaliação estiver dentro do prazo de edição (7 dias) — só faz sentido para o autor.</summary>
    public bool PodeEditar { get; set; }
}

public class CarWashReviewsResponse
{
    public double Media { get; set; }
    public int Total { get; set; }
    /// <summary>Quantidade por nota: índice 0 = 1 estrela ... índice 4 = 5 estrelas.</summary>
    public int[] Distribuicao { get; set; } = new int[5];
    public List<ReviewResponse> Avaliacoes { get; set; } = [];
}
