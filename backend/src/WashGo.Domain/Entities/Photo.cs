using System.ComponentModel.DataAnnotations;
using WashGo.Domain.Enums;

namespace WashGo.Domain.Entities;

public class Photo 
{
    public int Id { get; set; }

    // Obrigatório: toda foto pertence a um lava jato
    public Guid CarWashId { get; set; }
    public CarWash CarWash { get; set; } = null!;

    // Opcional: preenchido apenas quando a foto for de um agendamento
    public Guid? BookingId { get; set; }
    public Booking? Booking { get; set; }

     // Caminho da imagem (URL do S3, Cloudinary, Azure Blob ou pasta local)
    [Required]
    [MaxLength(500)]
    public string Url { get; set; } = string.Empty;

    // Classifica onde a foto deve aparecer no sistema
    public PhotoTypeEnu Type { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
}