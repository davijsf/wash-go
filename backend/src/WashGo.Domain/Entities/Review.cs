namespace WashGo.Domain.Entities;

public class Review
{
    public int Id { get; set; }
    public Guid BookingId { get; set; }
    public float ? Nota { get; set; }
    public string ? Comentario { get; set; }
}