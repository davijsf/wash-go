using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using WashGo.Application.DTOs.CarWashes;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;
using WashGo.Domain.Entities;
using WashGo.Domain.Enums;
using WashGo.Infrastructure.Persistence;

namespace WashGo.Infrastructure.Services;

public class CarWashService(ApplicationDbContext context) : ICarWashService
{
    private static readonly HashSet<string> Ufs =
    [
        "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
        "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"
    ];

    private static readonly string[] NomesDias =
        ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

    public async Task<CarWashResponse?> GetMineAsync(Guid donoId)
    {
        var carWash = await context.CarWashes
            .AsNoTracking()
            .Include(c => c.Horarios)
            .FirstOrDefaultAsync(c => c.DonoId == donoId);

        return carWash is null ? null : ToResponse(carWash);
    }

    public async Task<CarWashResponse> SaveMineAsync(Guid donoId, SaveCarWashRequest request)
    {
        // 1) Validar e normalizar tudo ANTES de tocar no banco
        var nome = RequireText(request.Nome, "nome");
        var rua = RequireText(request.Rua, "rua");
        var numero = RequireText(request.Numero, "número");
        var bairro = RequireText(request.Bairro, "bairro");
        var cidade = RequireText(request.Cidade, "cidade");

        var estado = (request.Estado ?? string.Empty).Trim().ToUpperInvariant();
        if (!Ufs.Contains(estado))
            throw new BadRequestException("Estado inválido. Use a sigla, ex.: SP.");

        var cep = NormalizeCep(request.Cep);
        var horarios = ParseHorarios(request.Horarios);

        // 2) Buscar o lava-jato do dono (ou criar)
        var carWash = await context.CarWashes
            .Include(c => c.Horarios)
            .FirstOrDefaultAsync(c => c.DonoId == donoId);

        if (carWash is null)
        {
            carWash = new CarWash { DonoId = donoId };
            context.CarWashes.Add(carWash);
        }
        else
        {
            carWash.AtualizadoEm = DateTime.UtcNow;
        }

        carWash.Nome = nome;
        carWash.Descricao = CleanOrNull(request.Descricao);
        carWash.Telefone = CleanOrNull(request.Telefone);
        carWash.Rua = rua;
        carWash.Numero = numero;
        carWash.Bairro = bairro;
        carWash.Cidade = cidade;
        carWash.Estado = estado;
        carWash.Cep = cep;

        // 3) Sincronizar horários: atualiza os dias que já existem, cria os novos e remove os que saíram
        var existentes = carWash.Horarios.ToDictionary(h => h.DiaDaSemana);

        foreach (var (dia, abertura, fechamento) in horarios)
        {
            if (existentes.TryGetValue(dia, out var atual))
            {
                atual.HorarioAbertura = abertura;
                atual.HorarioFechamento = fechamento;
            }
            else
            {
                context.Horarios.Add(new BusinessHours
                {
                    CarWashId = carWash.Id,
                    DiaDaSemana = dia,
                    HorarioAbertura = abertura,
                    HorarioFechamento = fechamento
                });
            }
        }

        var diasNovos = horarios.Select(h => h.Dia).ToHashSet();
        foreach (var removido in carWash.Horarios.Where(h => !diasNovos.Contains(h.DiaDaSemana)).ToList())
            context.Horarios.Remove(removido);

        try
        {
            await context.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Duas requisições simultâneas tentando criar o primeiro lava-jato da mesma conta
            throw new ConflictException("Você já possui um lava-jato cadastrado.");
        }

        return ToResponse(carWash);
    }

    // Substitui o GetAllAsync atual em CarWashService (precisa de: using WashGo.Domain.Enums;)
    public async Task<List<PublicCarWashResponse>> GetAllAsync(
        string? estado = null, string? cidade = null, string? ordenarPor = null, int? limite = null)
    {
        var query = context.CarWashes.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(estado))
        {
            var uf = estado.Trim().ToLower();
            query = query.Where(c => c.Estado.ToLower() == uf);
        }
        if (!string.IsNullOrWhiteSpace(cidade))
        {
            var city = cidade.Trim().ToLower();
            query = query.Where(c => c.Cidade.ToLower() == city);
        }

        var projected = query.Select(c => new PublicCarWashResponse
        {
            Id = c.Id,
            Nome = c.Nome,
            Descricao = c.Descricao,
            Rua = c.Rua,
            Numero = c.Numero,
            Bairro = c.Bairro,
            Cidade = c.Cidade,
            Estado = c.Estado,
            Nota = context.Reviews.Where(r => r.CarWashId == c.Id).Average(r => (double?)r.Nota) ?? 0,
            TotalAvaliacoes = context.Reviews.Count(r => r.CarWashId == c.Id),
            PrecoMinimo = c.Servicos
                .Where(s => s.Status == ServiceStatusEnu.ATIVO)
                .SelectMany(s => s.Precos)
                .Min(p => (decimal?)p.Price)
        });

        var byRating = string.Equals(ordenarPor, "nota", StringComparison.OrdinalIgnoreCase);
        if (byRating)
            projected = projected.Where(x => x.TotalAvaliacoes > 0)
                .OrderByDescending(x => x.Nota).ThenByDescending(x => x.TotalAvaliacoes).ThenBy(x => x.Nome);
        else
            projected = projected.OrderBy(x => x.Nome);

        if (limite is > 0) projected = projected.Take(Math.Min(limite.Value, 50));

        var list = await projected.ToListAsync();
        foreach (var item in list) item.Nota = Math.Round(item.Nota, 1);
        return list;
    }


    // ---------- helpers ----------

    private static List<(DayOfWeek Dia, TimeOnly Abertura, TimeOnly Fechamento)> ParseHorarios(
        IEnumerable<BusinessHoursDto>? dtos)
    {
        var result = new List<(DayOfWeek, TimeOnly, TimeOnly)>();

        foreach (var h in dtos ?? Enumerable.Empty<BusinessHoursDto>())
        {
            if (h.DiaSemana is < 0 or > 6)
                throw new BadRequestException("Dia da semana inválido.");

            var dia = (DayOfWeek)h.DiaSemana;

            if (!TimeOnly.TryParseExact(h.Abertura, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var abertura) ||
                !TimeOnly.TryParseExact(h.Fechamento, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var fechamento))
                throw new BadRequestException($"{NomesDias[h.DiaSemana]}: horário inválido. Use o formato HH:mm.");

            if (abertura >= fechamento)
                throw new BadRequestException($"{NomesDias[h.DiaSemana]}: o fechamento deve ser depois da abertura.");

            if (result.Any(r => r.Item1 == dia))
                throw new BadRequestException($"{NomesDias[h.DiaSemana]} aparece mais de uma vez nos horários.");

            result.Add((dia, abertura, fechamento));
        }

        return result;
    }

    private static string RequireText(string? value, string campo)
    {
        var text = value?.Trim();
        if (string.IsNullOrWhiteSpace(text))
            throw new BadRequestException($"Informe o campo {campo}.");
        return text;
    }

    private static string? CleanOrNull(string? value)
    {
        var text = value?.Trim();
        return string.IsNullOrEmpty(text) ? null : text;
    }

    private static string? NormalizeCep(string? cep)
    {
        if (string.IsNullOrWhiteSpace(cep)) return null;

        var digits = new string(cep.Where(char.IsDigit).ToArray());
        if (digits.Length != 8)
            throw new BadRequestException("CEP inválido. Informe 8 dígitos.");

        return digits;
    }

    private static CarWashResponse ToResponse(CarWash c) => new()
    {
        Id = c.Id,
        Nome = c.Nome,
        Descricao = c.Descricao,
        Telefone = c.Telefone,
        Rua = c.Rua,
        Numero = c.Numero,
        Bairro = c.Bairro,
        Cidade = c.Cidade,
        Estado = c.Estado,
        Cep = c.Cep,
        Horarios = c.Horarios
            .OrderBy(h => h.DiaDaSemana)
            .Select(h => new BusinessHoursDto
            {
                DiaSemana = (int)h.DiaDaSemana,
                Abertura = h.HorarioAbertura.ToString("HH:mm", CultureInfo.InvariantCulture),
                Fechamento = h.HorarioFechamento.ToString("HH:mm", CultureInfo.InvariantCulture)
            })
            .ToList()
    };
}
