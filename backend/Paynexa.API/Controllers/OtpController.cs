using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Paynexa.Infrastructure.Persistence;
using Paynexa.API.Services;
using System.Collections.Concurrent;

namespace Paynexa.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class OtpController : ControllerBase
    {
        private readonly PaynexaDbContext _db;
        private readonly EmailService _email;

        // In-memory OTP store: email → (otp, expiry)
        // In production use Redis or a DB table
        private static readonly ConcurrentDictionary<string, (string Otp, DateTime Expiry)> _otpStore = new();

        public OtpController(PaynexaDbContext db, EmailService email)
        {
            _db = db;
            _email = email;
        }

        // POST /api/otp/send
        // Body: { "email": "user@example.com" }
        [HttpPost("send")]
        public async Task<IActionResult> SendOtp([FromBody] SendOtpRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Email))
                return BadRequest(new { message = "Email is required." });

            // Check user exists
            var user = await _db.Users
                .FirstOrDefaultAsync(u => u.Email == req.Email.ToLower().Trim());

            // Always return success even if email not found (security best practice)
            if (user == null)
                return Ok(new { message = "If this email exists, an OTP has been sent." });

            // Generate 6-digit OTP
            var otp = new Random().Next(100000, 999999).ToString();

            // Store with 10 minute expiry
            _otpStore[req.Email.ToLower()] = (otp, DateTime.UtcNow.AddMinutes(10));

            // Send OTP email
            try
            {
                await _email.SendOtpEmailAsync(user.Email, user.FirstName, otp);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "Failed to send email. Check email config.", error = ex.Message });
            }

            return Ok(new { message = "OTP sent to your email. Valid for 10 minutes." });
        }

        // POST /api/otp/verify
        // Body: { "email": "...", "otp": "123456", "newPassword": "..." }
        [HttpPost("verify")]
        public async Task<IActionResult> VerifyOtp([FromBody] VerifyOtpRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Email) ||
                string.IsNullOrWhiteSpace(req.Otp) ||
                string.IsNullOrWhiteSpace(req.NewPassword))
                return BadRequest(new { message = "Email, OTP and new password are required." });

            var email = req.Email.ToLower().Trim();

            // Check OTP exists
            if (!_otpStore.TryGetValue(email, out var stored))
                return BadRequest(new { message = "No OTP found for this email. Please request a new one." });

            // Check expiry
            if (DateTime.UtcNow > stored.Expiry)
            {
                _otpStore.TryRemove(email, out _);
                return BadRequest(new { message = "OTP has expired. Please request a new one." });
            }

            // Check OTP matches
            if (stored.Otp != req.Otp.Trim())
                return BadRequest(new { message = "Invalid OTP. Please check and try again." });

            // OTP valid — update password
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null)
                return NotFound(new { message = "User not found." });

            if (req.NewPassword.Length < 6)
                return BadRequest(new { message = "Password must be at least 6 characters." });

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
            await _db.SaveChangesAsync();

            // Remove used OTP
            _otpStore.TryRemove(email, out _);

            // Send confirmation email
            _ = Task.Run(async () => {
                try { await _email.SendPasswordChangedAsync(user.Email, user.FirstName); }
                catch { }
            });

            return Ok(new { message = "Password reset successfully! You can now login." });
        }
    }

    public class SendOtpRequest { public string Email { get; set; } = ""; }
    public class VerifyOtpRequest
    {
        public string Email { get; set; } = "";
        public string Otp { get; set; } = "";
        public string NewPassword { get; set; } = "";
    }
}