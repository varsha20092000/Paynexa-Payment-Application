using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Paynexa.Domain.Entities;
using Paynexa.Infrastructure.Persistence;
using Paynexa.API.Services;
using System.Security.Claims;

namespace Paynexa.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TransferController : ControllerBase
    {
        private readonly PaynexaDbContext _db;
        private readonly EmailService _email;

        public TransferController(PaynexaDbContext db, EmailService email)
        {
            _db = db;
            _email = email;
        }

        private Guid? GetUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return claim != null ? Guid.Parse(claim) : null;
        }

        // GET /api/Transfer
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAll()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var transfers = await _db.Transfers
                .Where(t => t.UserId == userId)
                .OrderByDescending(t => t.CreatedAt)
                .Select(t => new
                {
                    t.Id,
                    t.UserId,
                    t.SendAmount,
                    t.SendCurrency,
                    t.ReceiveAmount,
                    t.ReceiveCurrency,
                    t.ExchangeRate,
                    t.Fee,
                    t.Status,
                    t.ReferenceNumber,
                    t.CreatedAt,
                    t.DeliveredAt
                })
                .ToListAsync();

            return Ok(transfers);
        }

        // POST /api/Transfer
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateTransferRequest req)
        {
            var userId = GetUserId() ?? Guid.Parse("00000000-0000-0000-0000-000000000001");

            // Ensure demo user exists
            var user = await _db.Users.FindAsync(userId);
            if (user == null)
            {
                user = new User
                {
                    Id = userId,
                    FirstName = "Demo",
                    LastName = "User",
                    Email = "demo@paynexa.com",
                    PasswordHash = "demo",
                    Country = "UAE",
                    IsVerified = true,
                    CreatedAt = DateTime.UtcNow
                };
                _db.Users.Add(user);
                await _db.SaveChangesAsync();
            }

            // Ensure demo recipient
            var recipientId = Guid.Parse("00000000-0000-0000-0000-000000000002");
            var recipient = await _db.Recipients.FindAsync(recipientId);
            if (recipient == null)
            {
                recipient = new Recipient
                {
                    Id = recipientId,
                    UserId = userId,
                    FullName = "Demo Recipient",
                    Country = "India",
                    BankName = "HDFC Bank",
                    AccountNumber = "1234567890",
                    IBAN = "",
                    DeliveryMethod = "Bank Transfer",
                    CreatedAt = DateTime.UtcNow
                };
                _db.Recipients.Add(recipient);
                await _db.SaveChangesAsync();
            }

            // Exchange rates
            var rates = new Dictionary<string, decimal>
            {
                {"AED",3.675m},{"INR",83.12m},{"PKR",278.5m},
                {"PHP",56.8m}, {"BDT",109.7m},{"GBP",0.786m},{"EUR",0.918m}
            };
            decimal rate = rates.ContainsKey(req.ReceiveCurrency) ? rates[req.ReceiveCurrency] : 1m;

            var transfer = new Transfer
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                RecipientId = recipientId,
                SendAmount = req.SendAmount,
                SendCurrency = req.SendCurrency,
                ReceiveAmount = Math.Round(req.SendAmount * rate, 2),
                ReceiveCurrency = req.ReceiveCurrency,
                ExchangeRate = rate,
                Fee = 0,
                Status = "Processing",
                ReferenceNumber = "PNX-" + new Random().Next(10000000, 99999999),
                CreatedAt = DateTime.UtcNow
            };

            _db.Transfers.Add(transfer);
            await _db.SaveChangesAsync();

            // Send transfer confirmation email
            _ = Task.Run(async () => {
                try
                {
                    await _email.SendTransferConfirmationAsync(
                        user.Email, user.FirstName,
                        transfer.SendAmount, transfer.SendCurrency,
                        transfer.ReceiveAmount, transfer.ReceiveCurrency,
                        transfer.ReferenceNumber, recipient.FullName);
                }
                catch { }
            });

            // Auto-complete after 30 seconds + send completion email
            _ = Task.Run(async () => {
                await Task.Delay(30000);
                try
                {
                    using var scope = HttpContext.RequestServices.CreateScope();
                    var db2 = scope.ServiceProvider.GetRequiredService<PaynexaDbContext>();
                    var t2 = await db2.Transfers.FindAsync(transfer.Id);
                    if (t2 != null && t2.Status == "Processing")
                    {
                        t2.Status = "Completed";
                        t2.DeliveredAt = DateTime.UtcNow;
                        await db2.SaveChangesAsync();

                        // Send completed email
                        await _email.SendTransferCompletedAsync(
                            user.Email, user.FirstName,
                            t2.ReceiveAmount, t2.ReceiveCurrency,
                            t2.ReferenceNumber, recipient.FullName);
                    }
                }
                catch { }
            });

            return Ok(new
            {
                transfer.Id,
                transfer.ReferenceNumber,
                transfer.SendAmount,
                transfer.SendCurrency,
                transfer.ReceiveAmount,
                transfer.ReceiveCurrency,
                transfer.ExchangeRate,
                transfer.Status,
                transfer.CreatedAt
            });
        }

        // PATCH /api/Transfer/{id}/status
        [HttpPatch("{id}/status")]
        public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateStatusRequest req)
        {
            var transfer = await _db.Transfers.FindAsync(id);
            if (transfer == null) return NotFound();

            transfer.Status = req.Status;
            if (req.Status == "Completed") transfer.DeliveredAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return Ok(new { transfer.Id, transfer.Status, transfer.DeliveredAt });
        }
    }

    public class CreateTransferRequest
    {
        public decimal SendAmount { get; set; }
        public string SendCurrency { get; set; } = "USD";
        public string ReceiveCurrency { get; set; } = "AED";
    }
    public class UpdateStatusRequest
    {
        public string Status { get; set; } = "Completed";
    }
}