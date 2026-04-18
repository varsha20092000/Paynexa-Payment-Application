using System.Text.Json.Serialization;

namespace Paynexa.Domain.Entities;

public class Transfer
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid RecipientId { get; set; }

    public decimal SendAmount { get; set; }
    public string SendCurrency { get; set; } = "USD";

    public decimal ReceiveAmount { get; set; }
    public string ReceiveCurrency { get; set; } = "AED";

    public decimal ExchangeRate { get; set; }
    public decimal Fee { get; set; } = 0;

    public string Status { get; set; } = "Pending";
    public string ReferenceNumber { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? DeliveredAt { get; set; }

    // JsonIgnore = ignore these during API requests
    [JsonIgnore]
    public User? User { get; set; }

    [JsonIgnore]
    public Recipient? Recipient { get; set; }
}