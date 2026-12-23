using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using WashGo.Application.DTOs.Fipe;
using WashGo.Application.Exceptions;
using WashGo.Application.Interfaces;

namespace WashGo.Infrastructure.Services;

/// <summary>
/// Consulta a tabela FIPE (API pública fipe.parallelum.com.br, v2) e guarda o resultado em cache:
/// o limite sem token é de ~500 requisições por dia e a lista de marcas/modelos quase não muda.
/// </summary>
public class FipeService(HttpClient http, IMemoryCache cache, ILogger<FipeService> logger) : IFipeService
{
    private static readonly string[] AllowedTypes = ["cars", "motorcycles"];
    private static readonly TimeSpan CacheTime = TimeSpan.FromHours(24);

    public Task<List<FipeItem>> GetBrandsAsync(string type)
        => GetListAsync(type, $"{CheckType(type)}/brands");

    public Task<List<FipeItem>> GetModelsAsync(string type, string brandId)
        => GetListAsync(type, $"{CheckType(type)}/brands/{CheckId(brandId)}/models");

    public Task<List<FipeItem>> GetYearsAsync(string type, string brandId, string modelId)
        => GetListAsync(type, $"{CheckType(type)}/brands/{CheckId(brandId)}/models/{CheckId(modelId)}/years");

    private async Task<List<FipeItem>> GetListAsync(string type, string path)
    {
        var key = $"fipe:{path}";
        if (cache.TryGetValue(key, out List<FipeItem>? cached) && cached is not null)
            return cached;

        try
        {
            using var response = await http.GetAsync(path);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("FIPE respondeu {Status} para {Path}", (int)response.StatusCode, path);
                throw new BadRequestException("Não foi possível consultar a tabela FIPE agora. Informe o veículo manualmente.");
            }

            await using var stream = await response.Content.ReadAsStreamAsync();
            using var doc = await JsonDocument.ParseAsync(stream);
            var items = Parse(doc.RootElement);

            cache.Set(key, items, CacheTime);
            return items;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            logger.LogWarning(ex, "Falha ao consultar a FIPE em {Path}", path);
            throw new BadRequestException("Não foi possível consultar a tabela FIPE agora. Informe o veículo manualmente.");
        }
    }

    /// <summary>Aceita lista simples [{code,name}] (v2) ou o formato antigo {modelos:[...]}.</summary>
    private static List<FipeItem> Parse(JsonElement root)
    {
        if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty("modelos", out var modelos))
            root = modelos;

        var list = new List<FipeItem>();
        if (root.ValueKind != JsonValueKind.Array) return list;

        foreach (var el in root.EnumerateArray())
        {
            var code = ReadString(el, "code", "codigo");
            var name = ReadString(el, "name", "nome");
            if (!string.IsNullOrWhiteSpace(code) && !string.IsNullOrWhiteSpace(name))
                list.Add(new FipeItem { Code = code, Name = name });
        }
        return list;
    }

    private static string ReadString(JsonElement el, params string[] names)
    {
        foreach (var n in names)
            if (el.TryGetProperty(n, out var v))
                return v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : v.ToString();
        return "";
    }

    private static string CheckType(string type)
        => AllowedTypes.Contains(type) ? type : throw new BadRequestException("Tipo de veículo inválido. Use cars ou motorcycles.");

    // ids da FIPE são números/códigos curtos; evita montar URL com lixo
    private static string CheckId(string id)
        => id.Length is > 0 and <= 20 && id.All(c => char.IsLetterOrDigit(c) || c is '-' or '_')
            ? id
            : throw new BadRequestException("Código inválido.");
}
