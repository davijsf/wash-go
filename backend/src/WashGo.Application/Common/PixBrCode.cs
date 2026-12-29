using System.Globalization;
using System.Text;

namespace WashGo.Application.Common;

/// <summary>
/// Gera o Pix "copia e cola" (BR Code estático, padrão do Banco Central) com chave, valor e identificador.
/// É só um texto: o dinheiro vai direto para a chave do lava-jato, sem intermediário.
/// </summary>
public static class PixBrCode
{
    public static string Build(string key, string beneficiaryName, string city, decimal amount, string txid)
    {
        var merchantAccount = Field("00", "br.gov.bcb.pix") + Field("01", key);

        var payload =
            Field("00", "01") +                                  // versão
            Field("01", "11") +                                  // QR estático
            Field("26", merchantAccount) +                       // conta do recebedor
            Field("52", "0000") +                                // categoria
            Field("53", "986") +                                 // BRL
            Field("54", amount.ToString("0.00", CultureInfo.InvariantCulture)) +
            Field("58", "BR") +
            Field("59", Clean(beneficiaryName, 25)) +
            Field("60", Clean(city, 15)) +
            Field("62", Field("05", CleanTxid(txid))) +          // identificador da transação
            "6304";                                              // CRC16 (calculado abaixo)

        return payload + Crc16(payload);
    }

    /// <summary>CRC16/CCITT-FALSE (poly 0x1021, init 0xFFFF), 4 dígitos hexadecimais maiúsculos.</summary>
    public static string Crc16(string text)
    {
        ushort crc = 0xFFFF;
        foreach (var b in Encoding.ASCII.GetBytes(text))
        {
            crc ^= (ushort)(b << 8);
            for (var i = 0; i < 8; i++)
                crc = (crc & 0x8000) != 0 ? (ushort)((crc << 1) ^ 0x1021) : (ushort)(crc << 1);
        }
        return crc.ToString("X4", CultureInfo.InvariantCulture);
    }

    private static string Field(string id, string value) => id + value.Length.ToString("00", CultureInfo.InvariantCulture) + value;

    /// <summary>Maiúsculas, sem acentos, só ASCII imprimível, cortado no limite do campo.</summary>
    private static string Clean(string text, int max)
    {
        var sb = new StringBuilder();
        foreach (var c in text.Normalize(NormalizationForm.FormD))
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark) continue;
            var u = char.ToUpperInvariant(c);
            if (u is >= ' ' and <= '~') sb.Append(u);
        }
        var s = sb.ToString().Trim();
        if (s.Length > max) s = s[..max].Trim();
        return s.Length == 0 ? "NA" : s;
    }

    private static string CleanTxid(string txid)
    {
        var s = new string(txid.Where(char.IsAsciiLetterOrDigit).ToArray());
        if (s.Length > 25) s = s[..25];
        return s.Length == 0 ? "***" : s;
    }
}
