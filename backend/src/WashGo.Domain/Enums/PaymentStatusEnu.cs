namespace WashGo.Domain.Enums;

public enum PaymentStatusEnu
{
    Pending = 1, // Aguardando pagamento
    Paid = 2, // Pago / Confirmado via Webhook
    Expired = 3, // Qr Code expirou sem pagamento
    Failed = 4, // falha na transação
    Refunded = 5 // estornado (caso o pagamento seja cancelado)
}