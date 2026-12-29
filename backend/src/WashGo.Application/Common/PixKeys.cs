using System.Text.RegularExpressions;
using WashGo.Application.Exceptions;
using WashGo.Domain.Enums;

namespace WashGo.Application.Common;

/// <summary>Valida e normaliza chaves Pix (é assim que elas precisam ir dentro do QR code).</summary>
public static partial class PixKeys
{
    public const int MaxLength = 77;

    public static string Normalize(PixKeyTypeEnu type, string? raw)
    {
        var value = raw?.Trim() ?? "";
        if (value.Length == 0)
            throw new BadRequestException("Informe a chave Pix.");

        switch (type)
        {
            case PixKeyTypeEnu.Cpf:
            {
                var d = Digits(value);
                if (d.Length != 11 || !ValidCpf(d)) throw new BadRequestException("CPF inválido.");
                return d;
            }
            case PixKeyTypeEnu.Cnpj:
            {
                var d = Digits(value);
                if (d.Length != 14 || !ValidCnpj(d)) throw new BadRequestException("CNPJ inválido.");
                return d;
            }
            case PixKeyTypeEnu.Email:
            {
                var e = value.ToLowerInvariant();
                if (e.Length > MaxLength || !EmailRegex().IsMatch(e)) throw new BadRequestException("E-mail inválido.");
                return e;
            }
            case PixKeyTypeEnu.Telefone:
            {
                var d = Digits(value);
                if (d.StartsWith("55") && d.Length is 12 or 13) return "+" + d;
                if (d.Length is 10 or 11) return "+55" + d;
                throw new BadRequestException("Telefone inválido. Use DDD + número.");
            }
            case PixKeyTypeEnu.Aleatoria:
            {
                if (!Guid.TryParse(value, out var g)) throw new BadRequestException("Chave aleatória inválida.");
                return g.ToString("D");
            }
            default:
                throw new BadRequestException("Tipo de chave inválido.");
        }
    }

    /// <summary>Versão para exibir sem expor a chave inteira ("•••.456.789-••").</summary>
    public static string Mask(PixKeyTypeEnu type, string key) => type switch
    {
        PixKeyTypeEnu.Email => key.Length <= 6 ? "••••" : key[..2] + "•••" + key[key.IndexOf('@')..],
        _ => key.Length <= 6 ? "••••" : key[..2] + new string('•', Math.Max(3, key.Length - 6)) + key[^4..]
    };

    private static string Digits(string s) => new(s.Where(char.IsAsciiDigit).ToArray());

    private static bool ValidCpf(string d)
    {
        if (d.Distinct().Count() == 1) return false;
        for (var len = 9; len <= 10; len++)
        {
            var sum = 0;
            for (var i = 0; i < len; i++) sum += (d[i] - '0') * (len + 1 - i);
            var dv = sum * 10 % 11 % 10;
            if (dv != d[len] - '0') return false;
        }
        return true;
    }

    private static bool ValidCnpj(string d)
    {
        if (d.Distinct().Count() == 1) return false;
        int[] w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        int[] w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        int Dv(int[] w, int len)
        {
            var sum = 0;
            for (var i = 0; i < len; i++) sum += (d[i] - '0') * w[i];
            var r = sum % 11;
            return r < 2 ? 0 : 11 - r;
        }
        return Dv(w1, 12) == d[12] - '0' && Dv(w2, 13) == d[13] - '0';
    }

    [GeneratedRegex(@"^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$")]
    private static partial Regex EmailRegex();
}
