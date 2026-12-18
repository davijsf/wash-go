using System.Data;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using WashGo.Application.DTOs.Bookings;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class BookingService(ApplicationDbContext context) : IBookingService
{
    private static readonly BookingStatusEnu[] StatusesThatBlockTime =
    [ BookingStatusEnu.Pending, BookingStatusEnu.Accepted, BookingStatusEnu.Paid ];

    public async Task<BookingResponse> CreateAsync(Guid clientId, CreateBookingRequest request)
    {
        if (request.CarWashId == Guid.Empty || request.ServiceId == Guid.Empty || request.VehicleId <= 0)
            throw new BadRequestException("Informe o lava-jato, o serviço e o veículo.");

        var requestedLocal = request.DataHora;
        var startsAtUtc = requestedLocal.UtcDateTime;
        if (startsAtUtc <= DateTime.UtcNow)
            throw new BadRequestException("O agendamento precisa ser em uma data futura.");

        var carWash = await context.CarWashes
            .Include(c => c.Horarios)
            .FirstOrDefaultAsync(c => c.Id == request.CarWashId)
            ?? throw new KeyNotFoundException("Lava-jato não encontrado.");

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

        if (service.DuracaoMinutos <= TimeSpan.Zero)
            throw new BadRequestException("A duração cadastrada para esse serviço é inválida.");

        // Horários do estabelecimento são horários locais; a requisição deve trazer o offset local.
        var localStart = requestedLocal.DateTime;
        var localEnd = localStart.Add(service.DuracaoMinutos);
        if (localEnd.Date != localStart.Date)
            throw new BadRequestException("O serviço precisa terminar no mesmo dia do agendamento.");

        var businessHours = carWash.Horarios.FirstOrDefault(h => h.DiaDaSemana == localStart.DayOfWeek);
        if (businessHours is null ||
            TimeOnly.FromDateTime(localStart) < businessHours.HorarioAbertura ||
            TimeOnly.FromDateTime(localEnd) > businessHours.HorarioFechamento)
        {
            throw new BadRequestException("O horário solicitado está fora do funcionamento do lava-jato.");
        }

        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            var requestedEndUtc = startsAtUtc.Add(service.DuracaoMinutos);
            var existing = await context.Bookings
                .Include(b => b.Service)
                .Where(b => b.CarWashId == carWash.Id && StatusesThatBlockTime.Contains(b.Status))
                .Where(b => b.DataHora < requestedEndUtc)
                .ToListAsync();

            var overlaps = existing.Any(b =>
                b.DataHora < requestedEndUtc &&
                b.DataHora.Add(b.DuracaoMinutos) > startsAtUtc);

            if (overlaps)
                throw new ConflictException("Esse horário acabou de ficar indisponível. Escolha outro horário.");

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
        catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.SerializationFailure)
        {
            await transaction.RollbackAsync();
            throw new ConflictException("Não foi possível reservar esse horário porque ele foi ocupado. Tente outro.");
        }
    }

    public async Task<List<BookingResponse>> GetClientBookingsAsync(Guid clientId)
    {
        var bookings = await QueryBookings()
            .Where(b => b.ClientId == clientId)
            .OrderByDescending(b => b.DataHora)
            .ToListAsync();
        return bookings.Select(Map).ToList();
    }

    public async Task<List<BookingResponse>> GetCarWashBookingsAsync(Guid donoId, DateOnly? data = null)
    {
        var carWash = await context.CarWashes.AsNoTracking()
            .FirstOrDefaultAsync(c => c.DonoId == donoId)
            ?? throw new KeyNotFoundException("Nenhum lava-jato encontrado para este proprietário.");

        var query = QueryBookings().Where(b => b.CarWashId == carWash.Id);
        if (data.HasValue)
        {
            var start = data.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            var end = start.AddDays(1);
            query = query.Where(b => b.DataHora >= start && b.DataHora < end);
        }

        var bookings = await query.OrderBy(b => b.DataHora).ToListAsync();
        return bookings.Select(Map).ToList();
    }

    public async Task<BookingResponse> UpdateStatusAsync(Guid donoId, Guid bookingId, BookingStatusEnu status)
    {
        if (!Enum.IsDefined(status) || status == BookingStatusEnu.Paid)
            throw new BadRequestException("Situação solicitada inválida.");

        var carWash = await context.CarWashes.FirstOrDefaultAsync(c => c.DonoId == donoId)
            ?? throw new KeyNotFoundException("Nenhum lava-jato encontrado para este proprietário.");

        var booking = await context.Bookings
            .Include(b => b.Client)
            .Include(b => b.CarWash)
            .Include(b => b.Service)
            .Include(b => b.Vehicle)
            .FirstOrDefaultAsync(b => b.Id == bookingId && b.CarWashId == carWash.Id)
            ?? throw new KeyNotFoundException("Agendamento não encontrado.");

        var allowed = booking.Status switch
        {
            BookingStatusEnu.Pending => status is BookingStatusEnu.Accepted or BookingStatusEnu.Rejected or BookingStatusEnu.Canceled,
            BookingStatusEnu.Accepted => status is BookingStatusEnu.Completed or BookingStatusEnu.Canceled,
            BookingStatusEnu.Paid => status == BookingStatusEnu.Completed,
            _ => false
        };

        if (!allowed)
            throw new BadRequestException($"Não é possível alterar o agendamento de {booking.Status} para {status}.");

        booking.Status = status;
        await context.SaveChangesAsync();
        return Map(booking);
    }

    private IQueryable<Booking> QueryBookings() => context.Bookings
        .AsNoTracking()
        .Include(b => b.Client)
        .Include(b => b.CarWash)
        .Include(b => b.Service)
        .Include(b => b.Vehicle);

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
        DataHora = new DateTimeOffset(DateTime.SpecifyKind(b.DataHora, DateTimeKind.Utc)),
        DuracaoMinutos = b.DuracaoMinutos,
        Valor = b.Valor,
        Status = b.Status,
        ClientId = b.ClientId,
        ClienteNome = b.Client.Nome
    };
}
