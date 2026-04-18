using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Paynexa.Infrastructure.Persistence;
using Paynexa.Domain.Entities;
using Paynexa.API.Services;

namespace Paynexa.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly PaynexaDbContext _db;
        private readonly IConfiguration _config;
        private readonly EmailService _email;

        public AuthController(PaynexaDbContext db, IConfiguration config, EmailService email)
        {
            _db = db;
            _config = config;
            _email = email;
        }

        // POST /api/auth/register
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
                return BadRequest(new { message = "Email and password are required." });

            var exists = await _db.Users.AnyAsync(u => u.Email == req.Email.ToLower());
            if (exists)
                return Conflict(new { message = "An account with this email already exists." });

            string passwordHash = BCrypt.Net.BCrypt.HashPassword(req.Password);

            var user = new User
            {
                Id = Guid.NewGuid(),
                FirstName = req.FirstName.Trim(),
                LastName = req.LastName.Trim(),
                Email = req.Email.ToLower().Trim(),
                PhoneNumber = req.PhoneNumber?.Trim() ?? "",
                PasswordHash = passwordHash,
                Country = req.Country?.Trim() ?? "",
                IsVerified = false,
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(user);
            await _db.SaveChangesAsync();

            // Send welcome email (fire and forget — don't block response)
            _ = Task.Run(async () => {
                try { await _email.SendWelcomeEmailAsync(user.Email, user.FirstName); }
                catch { /* Email failure should not break registration */ }
            });

            return Ok(new AuthResponse
            {
                Token = GenerateJwtToken(user),
                UserId = user.Id,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            });
        }

        // POST /api/auth/login
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
                return BadRequest(new { message = "Email and password are required." });

            var user = await _db.Users
                .FirstOrDefaultAsync(u => u.Email == req.Email.ToLower());

            if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
                return Unauthorized(new { message = "Invalid email or password." });

            return Ok(new AuthResponse
            {
                Token = GenerateJwtToken(user),
                UserId = user.Id,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            });
        }

        // GET /api/auth/me
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> Me()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userIdClaim == null) return Unauthorized();

            var user = await _db.Users.FindAsync(Guid.Parse(userIdClaim));
            if (user == null) return NotFound();

            return Ok(new
            {
                user.Id,
                user.FirstName,
                user.LastName,
                user.Email,
                user.PhoneNumber,
                user.Country,
                user.IsVerified,
                user.CreatedAt
            });
        }

        // PUT /api/auth/profile
        [HttpPut("profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest req)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userIdClaim == null) return Unauthorized();

            var user = await _db.Users.FindAsync(Guid.Parse(userIdClaim));
            if (user == null) return NotFound();

            user.FirstName = req.FirstName?.Trim() ?? user.FirstName;
            user.LastName = req.LastName?.Trim() ?? user.LastName;
            user.PhoneNumber = req.PhoneNumber?.Trim() ?? user.PhoneNumber;
            user.Country = req.Country?.Trim() ?? user.Country;

            await _db.SaveChangesAsync();

            return Ok(new AuthResponse
            {
                Token = GenerateJwtToken(user),
                UserId = user.Id,
                FirstName = user.FirstName,
                LastName = user.LastName,
                Email = user.Email,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            });
        }

        // POST /api/auth/change-password
        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userIdClaim == null) return Unauthorized();

            var user = await _db.Users.FindAsync(Guid.Parse(userIdClaim));
            if (user == null) return NotFound();

            if (!BCrypt.Net.BCrypt.Verify(req.OldPassword, user.PasswordHash))
                return BadRequest(new { message = "Current password is incorrect." });

            if (req.NewPassword.Length < 6)
                return BadRequest(new { message = "New password must be at least 6 characters." });

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
            await _db.SaveChangesAsync();

            // Send password changed email
            _ = Task.Run(async () => {
                try { await _email.SendPasswordChangedAsync(user.Email, user.FirstName); }
                catch { }
            });

            return Ok(new { message = "Password changed successfully." });
        }

        private string GenerateJwtToken(User user)
        {
            var jwtKey = _config["Jwt:Key"] ?? throw new Exception("JWT Key not configured");
            var jwtIssuer = _config["Jwt:Issuer"] ?? "PaynexaAPI";
            var jwtAud = _config["Jwt:Audience"] ?? "PaynexaApp";

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email,          user.Email),
                new Claim(ClaimTypes.GivenName,      user.FirstName),
                new Claim(ClaimTypes.Surname,        user.LastName),
                new Claim("isVerified",              user.IsVerified.ToString())
            };

            var token = new JwtSecurityToken(
                issuer: jwtIssuer, audience: jwtAud,
                claims: claims, expires: DateTime.UtcNow.AddDays(7),
                signingCredentials: creds);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }

    public class RegisterRequest
    {
        public string FirstName { get; set; } = "";
        public string LastName { get; set; } = "";
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
        public string? PhoneNumber { get; set; }
        public string? Country { get; set; }
    }
    public class LoginRequest
    {
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }
    public class UpdateProfileRequest
    {
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Country { get; set; }
    }
    public class ChangePasswordRequest
    {
        public string OldPassword { get; set; } = "";
        public string NewPassword { get; set; } = "";
    }
    public class AuthResponse
    {
        public string Token { get; set; } = "";
        public Guid UserId { get; set; }
        public string FirstName { get; set; } = "";
        public string LastName { get; set; } = "";
        public string Email { get; set; } = "";
        public DateTime ExpiresAt { get; set; }
    }
}