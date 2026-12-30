using Microsoft.EntityFrameworkCore;
using WashGo.Application.Common;
using WashGo.Application.DTOs.Reviews;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class ReviewService(ApplicationDbContext context) : IReviewService
{
    private static readonly TimeSpan EditWindow = TimeSpan.FromDays(7);
    private const int MaxCommentLength = 500;

    public async Task<ReviewResponse> CreateAsync(Guid clientId, SaveReviewRequest request)
    {
        ValidateContent(request);

        var booking = await context.Bookings
            .Include(b => b.Service)
            .Include(b => b.CarWash)
            .FirstOrDefaultAsync(b => b.Id == request.BookingId && b.ClientId == clientId)
            ?? throw new NotFoundException("Agendamento não encontrado.");

        if (booking.Status != BookingStatusEnu.Completed)
            throw new BadRequestException("Você só pode avaliar depois que o serviço for concluído.");

        if (await context.Reviews.AnyAsync(r => r.BookingId == booking.Id))
            throw new ConflictException("Você já avaliou esse atendimento.");

        var review = new Review
        {
            Id = Guid.NewGuid(),
            BookingId = booking.Id,
            CarWashId = booking.CarWashId,
            ClientId = clientId,
            Nota = request.Nota,
            Comentario = CleanComment(request.Comentario),
            CriadoEm = DateTime.UtcNow
        };
        context.Reviews.Add(review);

        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Duas requisições ao mesmo tempo: o índice único de BookingId barra a segunda.
            throw new ConflictException("Você já avaliou esse atendimento.");
        }

        var client = await context.Users.AsNoTracking().FirstAsync(u => u.Id == clientId);
        return Map(review, booking.CarWash.Nome, booking.Service.Nome, client.Nome, isAuthor: true);
    }

    public async Task<ReviewResponse> UpdateAsync(Guid clientId, Guid reviewId, SaveReviewRequest request)
    {
        ValidateContent(request);

        var review = await context.Reviews
            .Include(r => r.CarWash)
            .Include(r => r.Booking).ThenInclude(b => b.Service)
            .Include(r => r.Client)
            .FirstOrDefaultAsync(r => r.Id == reviewId && r.ClientId == clientId)
            ?? throw new NotFoundException("Avaliação não encontrada.");

        if (DateTime.UtcNow - review.CriadoEm > EditWindow)
            throw new BadRequestException("O prazo de 7 dias para editar essa avaliação já passou.");

        review.Nota = request.Nota;
        review.Comentario = CleanComment(request.Comentario);
        review.AtualizadoEm = DateTime.UtcNow;
        await context.SaveChangesAsync();

        return Map(review, review.CarWash.Nome, review.Booking.Service.Nome, review.Client.Nome, isAuthor: true);
    }

    public async Task<List<ReviewResponse>> GetMineAsync(Guid clientId)
    {
        var list = await context.Reviews.AsNoTracking()
            .Include(r => r.CarWash)
            .Include(r => r.Booking).ThenInclude(b => b.Service)
            .Include(r => r.Client)
            .Where(r => r.ClientId == clientId)
            .OrderByDescending(r => r.CriadoEm)
            .Take(200)
            .ToListAsync();

        return list.Select(r => Map(r, r.CarWash.Nome, r.Booking.Service.Nome, r.Client.Nome, isAuthor: true)).ToList();
    }

    public async Task<CarWashReviewsResponse> GetForCarWashAsync(Guid carWashId)
    {
        if (!await context.CarWashes.AnyAsync(c => c.Id == carWashId))
            throw new NotFoundException("Lava-jato não encontrado.");
        return await BuildAsync(carWashId);
    }

    public async Task<CarWashReviewsResponse> GetForOwnerAsync(Guid donoId)
    {
        var carWashId = await context.CarWashes.AsNoTracking()
            .Where(c => c.DonoId == donoId).Select(c => (Guid?)c.Id).FirstOrDefaultAsync()
            ?? throw new NotFoundException("Cadastre seu lava-jato primeiro.");
        return await BuildAsync(carWashId);
    }

    // ------------------------------------------------------------------ helpers

    private async Task<CarWashReviewsResponse> BuildAsync(Guid carWashId)
    {
        // Resumo calculado no banco (cobre todas as avaliações, não só as 50 exibidas).
        var counts = await context.Reviews.AsNoTracking()
            .Where(r => r.CarWashId == carWashId)
            .GroupBy(r => r.Nota)
            .Select(g => new { Nota = g.Key, Qtd = g.Count() })
            .ToListAsync();

        var dist = new int[5];
        foreach (var c in counts) if (c.Nota is >= 1 and <= 5) dist[c.Nota - 1] = c.Qtd;
        var total = dist.Sum();
        var media = total == 0 ? 0 : Math.Round(Enumerable.Range(0, 5).Sum(i => (i + 1) * dist[i]) / (double)total, 1);

        var list = await context.Reviews.AsNoTracking()
            .Include(r => r.CarWash)
            .Include(r => r.Booking).ThenInclude(b => b.Service)
            .Include(r => r.Client)
            .Where(r => r.CarWashId == carWashId)
            .OrderByDescending(r => r.CriadoEm)
            .Take(50)
            .ToListAsync();

        return new CarWashReviewsResponse
        {
            Media = media,
            Total = total,
            Distribuicao = dist,
            Avaliacoes = list.Select(r => Map(r, r.CarWash.Nome, r.Booking.Service.Nome, r.Client.Nome, isAuthor: false)).ToList()
        };
    }

    private static void ValidateContent(SaveReviewRequest request)
    {
        if (request.Nota is < 1 or > 5)
            throw new BadRequestException("A nota deve ser de 1 a 5.");
        if (request.Comentario is { Length: > MaxCommentLength })
            throw new BadRequestException($"O comentário pode ter até {MaxCommentLength} caracteres.");
    }

    private static string? CleanComment(string? c) => string.IsNullOrWhiteSpace(c) ? null : c.Trim();

    /// <summary>"Maria da Silva" -> "Maria S."</summary>
    private static string ShortName(string full)
    {
        var parts = full.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return parts.Length < 2 ? full.Trim() : $"{parts[0]} {char.ToUpperInvariant(parts[^1][0])}.";
    }

    private static ReviewResponse Map(Review r, string carWashNome, string servicoNome, string clienteNome, bool isAuthor) => new()
    {
        Id = r.Id,
        BookingId = r.BookingId,
        CarWashId = r.CarWashId,
        CarWashNome = carWashNome,
        ServicoNome = servicoNome,
        ClienteNome = ShortName(clienteNome),
        Nota = r.Nota,
        Comentario = r.Comentario,
        CriadoEm = BrazilClock.ToOffset(r.CriadoEm),
        AtualizadoEm = r.AtualizadoEm is null ? null : BrazilClock.ToOffset(r.AtualizadoEm.Value),
        PodeEditar = isAuthor && DateTime.UtcNow - r.CriadoEm <= EditWindow
    };
}
