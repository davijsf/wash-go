using System.Globalization;
using Microsoft.EntityFrameworkCore;
using WashGo.Application.Common;
using WashGo.Application.DTOs.Bookings;
using WashGo.Application.DTOs.Pix;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class BookingService(ApplicationDbContext context) : IBookingService
{
    private const int SlotStepMinutes = 30;
    private const int MaxDaysAhead = 60;
    private const int MaxPendingPerClient = 5;
    private static readonly TimeSpan MinLeadTime = TimeSpan.FromMinutes(30);

    /// <summary>Quem ocupa a agenda (Rejeitado e Cancelado liberam o horário).</summary>
    private static readonly BookingStatusEnu[] StatusesThatBlockTime =
    [
        BookingStatusEnu.Pending, BookingStatusEnu.Accepted, BookingStatusEnu.Paid, BookingStatusEnu.Completed
    ];

    // ---------------------------------------------------------------- disponibilidade

    public async Task<AvailabilityResponse> GetAvailabilityAsync(Guid carWashId, Guid serviceId, DateOnly date)
    {
        var carWash = await context.CarWashes.AsNoTracking()
            .Include(c => c.Horarios)
            .FirstOrDefaultAsync(c => c.Id == carWashId)
            ?? throw new NotFoundException("Lava-jato não encontrado.");

        var service = await context.ServiceTypes.AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == serviceId && s.CarWashId == carWashId && s.Status == ServiceStatusEnu.ATIVO)
            ?? throw new NotFoundException("Serviço não encontrado.");

        var minutes = (int)service.DuracaoMinutos.TotalMinutes;
        var now = DateTime.UtcNow;
        EnsureDateInRange(date, now);

        var booked = await LoadBlockingAsync(carWashId, date);

        return new AvailabilityResponse
        {
            Data = date,
            DuracaoMinutos = minutes,
            Horarios = ComputeSlots(carWash, minutes, date, now, booked)
        };
    }

    // ---------------------------------------------------------------- criar

    public async Task<BookingResponse> CreateAsync(Guid clientId, CreateBookingRequest request)
    {
        if (request.CarWashId == Guid.Empty || request.ServiceId == Guid.Empty || request.VehicleId <= 0)
            throw new BadRequestException("Informe o lava-jato, o serviço e o veículo.");

        // O instante é o que vale; o offset enviado pelo cliente NÃO é usado para regras de horário.
        var startsAtUtc = request.DataHora.UtcDateTime;
        var now = DateTime.UtcNow;

        var carWash = await context.CarWashes
            .Include(c => c.Horarios)
            .FirstOrDefaultAsync(c => c.Id == request.CarWashId)
            ?? throw new NotFoundException("Lava-jato não encontrado.");

        var service = await context.ServiceTypes
            .Include(s => s.Precos)
            .FirstOrDefaultAsync(s => s.Id == request.ServiceId && s.CarWashId == carWash.Id)
            ?? throw new BadRequestException("O serviço não pertence a esse lava-jato.");

        if (service.Status != ServiceStatusEnu.ATIVO)
            throw new BadRequestException("Esse serviço não está disponível para agendamento.");

        var vehicle = await context.Vehicles
            .FirstOrDefaultAsync(v => v.Id == request.VehicleId && v.UserId == clientId)
            ?? throw new BadRequestException("Veículo não encontrado na sua conta.");

        var price = service.Precos.FirstOrDefault(p => p.VehicleCategory == vehicle.Category)
            ?? throw new BadRequestException("Esse serviço não possui preço para a categoria do veículo.");

        var minutes = (int)service.DuracaoMinutos.TotalMinutes;
        if (minutes <= 0)
            throw new BadRequestException("A duração cadastrada para esse serviço é inválida.");

        var date = BrazilClock.ToLocalDate(startsAtUtc);
        EnsureDateInRange(date, now);

        // Trava por lava-jato: pedidos simultâneos para o mesmo lava-jato são atendidos um de cada vez,
        // então o segundo enxerga o horário já ocupado.
        await using var transaction = await context.Database.BeginTransactionAsync();
        var lockKey = $"booking:{carWash.Id}";
        await context.Database.ExecuteSqlInterpolatedAsync(
            $"SELECT pg_advisory_xact_lock(hashtextextended({lockKey}, 0))");

        var pendentes = await context.Bookings
            .CountAsync(b => b.ClientId == clientId && b.Status == BookingStatusEnu.Pending);
        if (pendentes >= MaxPendingPerClient)
            throw new ConflictException($"Você já tem {MaxPendingPerClient} agendamentos aguardando confirmação.");

        // O servidor recalcula os horários: só vale um horário realmente oferecido
        // (dentro do funcionamento, na grade, no futuro e sem conflito).
        var booked = await LoadBlockingAsync(carWash.Id, date);
        var slots = ComputeSlots(carWash, minutes, date, now, booked);
        if (!slots.Any(s => s.Inicio.UtcDateTime == startsAtUtc))
            throw new ConflictException("Esse horário não está disponível. Escolha outro.");

        var booking = new Booking
        {
            Id = Guid.NewGuid(),
            ClientId = clientId,
            CarWashId = carWash.Id,
            ServiceId = service.Id,
            VehicleId = vehicle.Id,
            DataHora = startsAtUtc,
            DuracaoMinutos = service.DuracaoMinutos,
            Valor = price.Price,
            Status = BookingStatusEnu.Pending
        };

        context.Bookings.Add(booking);
        await context.SaveChangesAsync();
        await transaction.CommitAsync();

        booking.Client = await context.Users.AsNoTracking().FirstAsync(u => u.Id == clientId);
        booking.CarWash = carWash;
        booking.Service = service;
        booking.Vehicle = vehicle;
        return Map(booking);
    }

    // ---------------------------------------------------------------- cliente

    public async Task<List<BookingResponse>> GetClientBookingsAsync(Guid clientId)
    {
        var bookings = await QueryBookings()
            .Where(b => b.ClientId == clientId)
            .OrderByDescending(b => b.DataHora)
            .Take(200)
            .ToListAsync();

        var ids = bookings.Select(b => b.Id).ToList();
        var reviews = await context.Reviews.AsNoTracking()
            .Where(r => ids.Contains(r.BookingId))
            .Select(r => new { r.BookingId, r.Id, r.Nota })
            .ToDictionaryAsync(r => r.BookingId);

        return bookings.Select(b =>
        {
            var dto = Map(b);
            if (reviews.TryGetValue(b.Id, out var r)) { dto.AvaliacaoId = r.Id; dto.AvaliacaoNota = r.Nota; }
            return dto;
        }).ToList();
    }

    public async Task<BookingResponse> CancelAsClientAsync(Guid clientId, Guid bookingId)
    {
        var booking = await LoadForUpdate(b => b.Id == bookingId && b.ClientId == clientId);

        if (booking.Status == BookingStatusEnu.Paid)
            throw new ConflictException("Este agendamento já foi pago. Fale com o lava-jato para cancelar e combinar o reembolso.");
        if (booking.Status is not (BookingStatusEnu.Pending or BookingStatusEnu.Accepted))
            throw new ConflictException("Este agendamento não pode mais ser cancelado.");

        booking.Status = BookingStatusEnu.Canceled;
        await context.SaveChangesAsync();
        return Map(booking);
    }

    // ---------------------------------------------------------------- dono

    public async Task<List<BookingResponse>> GetCarWashBookingsAsync(Guid donoId, DateOnly? data = null)
    {
        var carWash = await context.CarWashes.AsNoTracking()
            .FirstOrDefaultAsync(c => c.DonoId == donoId)
            ?? throw new NotFoundException("Nenhum lava-jato encontrado para este proprietário.");

        var query = QueryBookings().Where(b => b.CarWashId == carWash.Id);

        if (data.HasValue)
        {
            // o "dia" do dono é o dia no horário de Brasília, não em UTC
            var start = BrazilClock.ToUtc(data.Value, TimeOnly.MinValue);
            var end = start.AddDays(1);
            query = query.Where(b => b.DataHora >= start && b.DataHora < end);
        }

        var bookings = await query.OrderBy(b => b.DataHora).Take(300).ToListAsync();
        return bookings.Select(Map).ToList();
    }

    public async Task<BookingResponse> UpdateStatusAsync(Guid donoId, Guid bookingId, BookingStatusEnu status)
    {
        if (!Enum.IsDefined(status) || status == BookingStatusEnu.Paid)
            throw new BadRequestException("Situação solicitada inválida.");

        var carWash = await context.CarWashes.FirstOrDefaultAsync(c => c.DonoId == donoId)
            ?? throw new NotFoundException("Nenhum lava-jato encontrado para este proprietário.");

        var booking = await LoadForUpdate(b => b.Id == bookingId && b.CarWashId == carWash.Id);

        // Accepted -> Completed NÃO é permitido: concluir exige pagamento (Paid) antes.
        var allowed = booking.Status switch
        {
            BookingStatusEnu.Pending => status is BookingStatusEnu.Accepted or BookingStatusEnu.Rejected or BookingStatusEnu.Canceled,
            BookingStatusEnu.Accepted => status == BookingStatusEnu.Canceled,
            BookingStatusEnu.Paid => status is BookingStatusEnu.Completed or BookingStatusEnu.Canceled,
            _ => false
        };

        if (!allowed)
            throw new ConflictException($"Não é possível alterar o agendamento de {booking.Status} para {status}.");

        if (status == BookingStatusEnu.Accepted && booking.DataHora <= DateTime.UtcNow)
            throw new ConflictException("O horário deste agendamento já passou. Recuse o pedido.");

        booking.Status = status;
        await context.SaveChangesAsync();
        return Map(booking);
    }

    // ---------------------------------------------------------------- pagamento por Pix direto ao lava-jato

    /// <summary>Dados para o cliente pagar: Pix copia e cola com a chave do lava-jato e o valor do agendamento.</summary>
    public async Task<PixTransferResponse> GetPixTransferAsync(Guid clientId, Guid bookingId)
    {
        var booking = await LoadForUpdate(b => b.Id == bookingId && b.ClientId == clientId);

        if (booking.Status == BookingStatusEnu.Paid)
            throw new ConflictException("Este agendamento já está pago.");
        if (booking.Status != BookingStatusEnu.Accepted)
            throw new ConflictException("O pagamento só fica disponível depois que o lava-jato aceitar o pedido.");

        var carWash = booking.CarWash;
        if (carWash.PixTipoChave is null || string.IsNullOrEmpty(carWash.PixChave))
            throw new ConflictException("Este lava-jato ainda não cadastrou uma chave Pix. Combine o pagamento diretamente com ele.");

        // o valor vem SEMPRE do agendamento (servidor), nunca do cliente
        var txid = "WASHGO" + booking.Id.ToString("N")[..12].ToUpperInvariant();

        return new PixTransferResponse
        {
            BookingId = booking.Id,
            Valor = booking.Valor,
            Beneficiario = carWash.Nome,
            ChaveMascarada = PixKeys.Mask(carWash.PixTipoChave.Value, carWash.PixChave),
            CopiaECola = PixBrCode.Build(carWash.PixChave, carWash.Nome, carWash.Cidade, booking.Valor, txid),
            PagamentoInformado = booking.PagamentoInformadoEm is not null
        };
    }

    /// <summary>Cliente avisa "já paguei". Não muda o status: quem confirma é o dono.</summary>
    public async Task<BookingResponse> InformPaymentAsync(Guid clientId, Guid bookingId)
    {
        var booking = await LoadForUpdate(b => b.Id == bookingId && b.ClientId == clientId);

        if (booking.Status != BookingStatusEnu.Accepted)
            throw new ConflictException("Só é possível informar pagamento de um agendamento aceito e ainda não pago.");

        booking.PagamentoInformadoEm ??= DateTime.UtcNow;
        await context.SaveChangesAsync();
        return Map(booking);
    }

    /// <summary>Dono confirma que o dinheiro entrou na conta dele: Accepted -> Paid.</summary>
    public async Task<BookingResponse> ConfirmPaymentAsync(Guid donoId, Guid bookingId)
    {
        var booking = await LoadForOwner(donoId, bookingId);

        if (booking.Status != BookingStatusEnu.Accepted)
            throw new ConflictException("Só é possível confirmar o pagamento de agendamentos aceitos.");

        booking.Status = BookingStatusEnu.Paid;
        booking.PagoEm = DateTime.UtcNow;
        await context.SaveChangesAsync();
        return Map(booking);
    }

    /// <summary>Dono não encontrou o pagamento: limpa o aviso e o cliente pode tentar de novo.</summary>
    public async Task<BookingResponse> DenyPaymentAsync(Guid donoId, Guid bookingId)
    {
        var booking = await LoadForOwner(donoId, bookingId);

        if (booking.Status != BookingStatusEnu.Accepted)
            throw new ConflictException("Só é possível recusar o aviso de pagamento de agendamentos aceitos.");

        booking.PagamentoInformadoEm = null;
        await context.SaveChangesAsync();
        return Map(booking);
    }

    private async Task<Booking> LoadForOwner(Guid donoId, Guid bookingId)
    {
        var carWash = await context.CarWashes.AsNoTracking().FirstOrDefaultAsync(c => c.DonoId == donoId)
            ?? throw new NotFoundException("Nenhum lava-jato encontrado para este proprietário.");
        return await LoadForUpdate(b => b.Id == bookingId && b.CarWashId == carWash.Id);
    }

    // ---------------------------------------------------------------- helpers

    private async Task<Booking> LoadForUpdate(System.Linq.Expressions.Expression<Func<Booking, bool>> filter)
        => await context.Bookings
            .Include(b => b.Client).Include(b => b.CarWash).Include(b => b.Service).Include(b => b.Vehicle)
            .FirstOrDefaultAsync(filter)
            ?? throw new NotFoundException("Agendamento não encontrado.");

    private IQueryable<Booking> QueryBookings() => context.Bookings
        .AsNoTracking()
        .Include(b => b.Client).Include(b => b.CarWash).Include(b => b.Service).Include(b => b.Vehicle);

    private static void EnsureDateInRange(DateOnly date, DateTime nowUtc)
    {
        if (date > BrazilClock.ToLocalDate(nowUtc).AddDays(MaxDaysAhead))
            throw new BadRequestException($"Só é possível agendar com até {MaxDaysAhead} dias de antecedência.");
    }

    /// <summary>Agendamentos que ocupam a agenda e encostam no dia local informado: (início, fim) em UTC.</summary>
    private async Task<List<(DateTime Inicio, DateTime Fim)>> LoadBlockingAsync(Guid carWashId, DateOnly date)
    {
        var dayStart = BrazilClock.ToUtc(date, TimeOnly.MinValue);
        var dayEnd = dayStart.AddDays(1);

        // a duração é filtrada em memória (um serviço pode durar até algumas horas)
        var rows = await context.Bookings.AsNoTracking()
            .Where(b => b.CarWashId == carWashId
                        && StatusesThatBlockTime.Contains(b.Status)
                        && b.DataHora < dayEnd
                        && b.DataHora > dayStart.AddDays(-1))
            .Select(b => new { b.DataHora, b.DuracaoMinutos })
            .ToListAsync();

        return rows
            .Select(r => (r.DataHora, r.DataHora.Add(r.DuracaoMinutos)))
            .Where(r => r.Item2 > dayStart)
            .ToList();
    }

    /// <summary>Grade de 30 min a partir da abertura; o serviço precisa terminar até o fechamento.</summary>
    private static List<SlotDto> ComputeSlots(
        CarWash carWash, int duracaoMinutos, DateOnly date, DateTime nowUtc,
        List<(DateTime Inicio, DateTime Fim)> booked)
    {
        var horario = carWash.Horarios.FirstOrDefault(h => h.DiaDaSemana == date.DayOfWeek);
        if (horario is null || duracaoMinutos <= 0)
            return [];

        var abertura = horario.HorarioAbertura.Hour * 60 + horario.HorarioAbertura.Minute;
        var fechamento = horario.HorarioFechamento.Hour * 60 + horario.HorarioFechamento.Minute;
        var earliest = nowUtc + MinLeadTime;

        var result = new List<SlotDto>();
        for (var min = abertura; min + duracaoMinutos <= fechamento; min += SlotStepMinutes)
        {
            var local = new TimeOnly(min / 60, min % 60);
            var inicio = BrazilClock.ToUtc(date, local);
            var fim = inicio.AddMinutes(duracaoMinutos);

            if (inicio < earliest) continue;
            if (booked.Any(b => b.Inicio < fim && b.Fim > inicio)) continue; // 1 vaga por lava-jato

            result.Add(new SlotDto
            {
                Inicio = BrazilClock.ToOffset(inicio),
                Hora = local.ToString("HH:mm", CultureInfo.InvariantCulture)
            });
        }
        return result;
    }

    private static BookingResponse Map(Booking b) => new()
    {
        Id = b.Id,
        CarWashId = b.CarWashId,
        CarWashNome = b.CarWash.Nome,
        ServiceId = b.ServiceId,
        ServicoNome = b.Service.Nome,
        VehicleId = b.VehicleId,
        Veiculo = $"{b.Vehicle.Brand} {b.Vehicle.Model} ({b.Vehicle.Year})",
        CategoriaVeiculo = b.Vehicle.Category,
        DataHora = BrazilClock.ToOffset(b.DataHora),
        DuracaoMinutos = b.DuracaoMinutos,
        Valor = b.Valor,
        Status = b.Status,
        ClientId = b.ClientId,
        ClienteNome = b.Client.Nome,
        PagamentoInformado = b.PagamentoInformadoEm is not null
    };
}
