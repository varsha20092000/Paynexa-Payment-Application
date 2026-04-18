using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Paynexa.Domain.Entities;
using Paynexa.Infrastructure.Persistence;
using System.Security.Claims;

namespace Paynexa.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RecipientController : ControllerBase
    {
        private readonly PaynexaDbContext _db;

        public RecipientController(PaynexaDbContext db)
        {
            _db = db;
        }

        private Guid? GetUserId()
        {
            var claim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return claim != null ? Guid.Parse(claim) : null;
        }

        // GET /api/Recipient — only current user's recipients
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetAll()
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var recipients = await _db.Recipients
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            return Ok(recipients);
        }

        // GET /api/Recipient/{id}
        [HttpGet("{id}")]
        [Authorize]
        public async Task<IActionResult> GetById(Guid id)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var r = await _db.Recipients
                .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);

            if (r == null) return NotFound();
            return Ok(r);
        }

        // POST /api/Recipient — add new recipient for current user
        [HttpPost]
        [Authorize]
        public async Task<IActionResult> Create([FromBody] CreateRecipientRequest req)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            if (string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Country))
                return BadRequest(new { message = "Full name and country are required." });

            var recipient = new Recipient
            {
                Id = Guid.NewGuid(),
                UserId = userId.Value,
                FullName = req.FullName.Trim(),
                Country = req.Country.Trim(),
                BankName = req.BankName?.Trim() ?? "",
                AccountNumber = req.AccountNumber?.Trim() ?? "",
                IBAN = req.IBAN?.Trim() ?? "",
                DeliveryMethod = req.DeliveryMethod?.Trim() ?? "Bank Transfer",
                CreatedAt = DateTime.UtcNow
            };

            _db.Recipients.Add(recipient);
            await _db.SaveChangesAsync();
            return Ok(recipient);
        }

        // DELETE /api/Recipient/{id}
        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> Delete(Guid id)
        {
            var userId = GetUserId();
            if (userId == null) return Unauthorized();

            var r = await _db.Recipients
                .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);

            if (r == null) return NotFound();

            _db.Recipients.Remove(r);
            await _db.SaveChangesAsync();
            return Ok(new { message = "Recipient deleted." });
        }
    }

    public class CreateRecipientRequest
    {
        public string FullName { get; set; } = "";
        public string Country { get; set; } = "";
        public string? BankName { get; set; }
        public string? AccountNumber { get; set; }
        public string? IBAN { get; set; }
        public string? DeliveryMethod { get; set; }
    }
}