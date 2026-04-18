using Microsoft.AspNetCore.Mvc;

namespace Paynexa.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ExchangeRateController : ControllerBase
{
    // GET /api/exchangerate?from=USD&to=AED
    [HttpGet]
    public IActionResult GetRate(
        [FromQuery] string from = "USD",
        [FromQuery] string to = "AED")
    {
        var rates = new Dictionary<string, decimal>
        {
            ["AED"] = 3.675m,
            ["INR"] = 83.12m,
            ["PKR"] = 278.5m,
            ["PHP"] = 56.8m,
            ["BDT"] = 109.7m,
            ["NPR"] = 133.2m,
            ["LKR"] = 312.0m,
            ["GBP"] = 0.786m,
            ["EUR"] = 0.918m
        };

        if (!rates.ContainsKey(to))
            return BadRequest(new
            {
                message = $"{to} currency not supported"
            });

        return Ok(new
        {
            from,
            to,
            rate = rates[to],
            fee = 0,
            updatedAt = DateTime.UtcNow
        });
    }

    // GET /api/exchangerate/all
    [HttpGet("all")]
    public IActionResult GetAll()
    {
        return Ok(new[]
        {
            new { currency = "AED", flag = "🇦🇪", rate = 3.675m },
            new { currency = "INR", flag = "🇮🇳", rate = 83.12m },
            new { currency = "PKR", flag = "🇵🇰", rate = 278.5m },
            new { currency = "PHP", flag = "🇵🇭", rate = 56.8m },
            new { currency = "BDT", flag = "🇧🇩", rate = 109.7m },
            new { currency = "GBP", flag = "🇬🇧", rate = 0.786m },
            new { currency = "EUR", flag = "🇪🇺", rate = 0.918m }
        });
    }
}