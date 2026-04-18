using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace Paynexa.API.Services
{
    public class EmailService
    {
        private readonly IConfiguration _config;

        public EmailService(IConfiguration config)
        {
            _config = config;
        }

        private async Task SendAsync(string toEmail, string toName, string subject, string htmlBody)
        {
            var from = _config["Email:From"] ?? "noreply@paynexa.com";
            var fromName = _config["Email:FromName"] ?? "Paynexa";
            var host = _config["Email:Host"] ?? "smtp.gmail.com";
            var port = int.Parse(_config["Email:Port"] ?? "587");
            var user = _config["Email:Username"] ?? "";
            var pass = _config["Email:Password"] ?? "";

            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(fromName, from));
            message.To.Add(new MailboxAddress(toName, toEmail));
            message.Subject = subject;
            message.Body = new TextPart("html") { Text = htmlBody };

            using var smtp = new SmtpClient();
            await smtp.ConnectAsync(host, port, SecureSocketOptions.StartTls);
            await smtp.AuthenticateAsync(user, pass);
            await smtp.SendAsync(message);
            await smtp.DisconnectAsync(true);
        }

        // ── 1. OTP Email ──────────────────────────────────────
        public async Task SendOtpEmailAsync(string toEmail, string firstName, string otp)
        {
            var digits = otp.ToCharArray();
            var html = $@"
<!DOCTYPE html><html><head><meta charset='utf-8'></head>
<body style='margin:0;padding:0;background:#0A1628;font-family:Arial,sans-serif;'>
  <div style='max-width:520px;margin:0 auto;padding:40px 20px;'>
    <div style='text-align:center;margin-bottom:28px;'>
      <h1 style='font-size:1.8rem;font-weight:900;color:#00D4FF;margin:0;letter-spacing:-1px;'>Paynexa</h1>
    </div>
    <div style='background:#112240;border-radius:20px;padding:36px;border:1px solid rgba(255,255,255,0.1);'>
      <div style='text-align:center;margin-bottom:24px;'>
        <div style='font-size:2.5rem;margin-bottom:10px;'>🔑</div>
        <h2 style='color:#E8F0FE;font-size:1.3rem;margin:0;'>Password Reset OTP</h2>
        <p style='color:#8892A4;margin-top:8px;font-size:.9rem;'>Hi {firstName}, use the code below to reset your password.</p>
      </div>

      <!-- OTP DIGITS -->
      <div style='text-align:center;margin:28px 0;'>
        <div style='display:inline-flex;gap:10px;'>
          {string.Join("", digits.Select(d => $"<div style='width:52px;height:64px;background:rgba(0,212,255,0.1);border:2px solid rgba(0,212,255,0.4);border-radius:12px;display:inline-flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:900;color:#00D4FF;font-family:monospace;'>{d}</div>"))}
        </div>
        <div style='margin-top:14px;font-size:.8rem;color:#8892A4;'>⏰ This code expires in <strong style='color:#F5A623;'>10 minutes</strong></div>
      </div>

      <!-- COPY CODE -->
      <div style='background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:14px;text-align:center;margin-bottom:20px;'>
        <div style='color:#8892A4;font-size:.78rem;margin-bottom:4px;'>YOUR OTP CODE</div>
        <div style='color:#00D4FF;font-size:2rem;font-weight:900;font-family:monospace;letter-spacing:8px;'>{otp}</div>
      </div>

      <div style='background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:12px;'>
        <p style='color:#F87171;margin:0;font-size:.82rem;text-align:center;'>⚠️ Never share this code with anyone. Paynexa will never ask for your OTP.</p>
      </div>
    </div>
    <div style='text-align:center;margin-top:20px;color:#8892A4;font-size:.75rem;'>
      <p>If you did not request this, you can safely ignore this email.</p>
      <p>© 2026 Paynexa Ltd. All rights reserved.</p>
    </div>
  </div>
</body></html>";
            await SendAsync(toEmail, firstName, $"🔑 {otp} is your Paynexa password reset code", html);
        }

        // ── 2. Welcome Email ──────────────────────────────────
        public async Task SendWelcomeEmailAsync(string toEmail, string firstName)
        {
            var html = $@"
<!DOCTYPE html><html><head><meta charset='utf-8'></head>
<body style='margin:0;padding:0;background:#0A1628;font-family:Arial,sans-serif;'>
  <div style='max-width:560px;margin:0 auto;padding:40px 20px;'>
    <div style='text-align:center;margin-bottom:28px;'>
      <h1 style='font-size:1.8rem;font-weight:900;color:#00D4FF;margin:0;'>Paynexa</h1>
    </div>
    <div style='background:#112240;border-radius:20px;padding:40px;border:1px solid rgba(255,255,255,0.1);'>
      <h2 style='color:#E8F0FE;font-size:1.4rem;margin-bottom:8px;'>Welcome to Paynexa, {firstName}! 🎉</h2>
      <p style='color:#8892A4;line-height:1.7;margin-bottom:24px;'>Your account is ready. Send money to 150+ countries with zero fees.</p>
      <div style='margin-bottom:24px;'>
        <div style='padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#E8F0FE;'>⚡ <strong>Instant Transfers</strong> — <span style='color:#8892A4;'>24/7, any country</span></div>
        <div style='padding:12px 0;border-bottom:1px solid rgba(255,255,255,0.06);color:#E8F0FE;'>💸 <strong>Zero Fees</strong> — <span style='color:#8892A4;'>No hidden charges ever</span></div>
        <div style='padding:12px 0;color:#E8F0FE;'>🔒 <strong>Bank-Level Security</strong> — <span style='color:#8892A4;'>FCA Licensed</span></div>
      </div>
      <div style='text-align:center;'>
        <a href='http://localhost:4200' style='background:linear-gradient(135deg,#00D4FF,#0099CC);color:#000;font-weight:700;padding:14px 36px;border-radius:50px;text-decoration:none;display:inline-block;'>Start Sending Money →</a>
      </div>
    </div>
    <div style='text-align:center;margin-top:20px;color:#8892A4;font-size:.75rem;'>© 2026 Paynexa Ltd.</div>
  </div>
</body></html>";
            await SendAsync(toEmail, firstName, "Welcome to Paynexa! 🎉 Your account is ready", html);
        }

        // ── 3. Transfer Confirmation ──────────────────────────
        public async Task SendTransferConfirmationAsync(
            string toEmail, string firstName,
            decimal sendAmount, string sendCurrency,
            decimal receiveAmount, string receiveCurrency,
            string referenceNumber, string recipientName)
        {
            var html = $@"
<!DOCTYPE html><html><head><meta charset='utf-8'></head>
<body style='margin:0;padding:0;background:#0A1628;font-family:Arial,sans-serif;'>
  <div style='max-width:520px;margin:0 auto;padding:40px 20px;'>
    <div style='text-align:center;margin-bottom:28px;'>
      <h1 style='font-size:1.8rem;font-weight:900;color:#00D4FF;margin:0;'>Paynexa</h1>
    </div>
    <div style='background:#112240;border-radius:20px;padding:36px;border:1px solid rgba(255,255,255,0.1);'>
      <div style='text-align:center;margin-bottom:24px;'>
        <div style='font-size:2.5rem;margin-bottom:8px;'>✅</div>
        <h2 style='color:#E8F0FE;font-size:1.3rem;margin:0;'>Transfer Initiated!</h2>
      </div>
      <div style='background:rgba(255,255,255,0.04);border-radius:12px;padding:18px;margin-bottom:18px;'>
        <div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);'><span style='color:#8892A4;'>Reference</span><span style='color:#00D4FF;font-family:monospace;font-weight:700;'>{referenceNumber}</span></div>
        <div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);'><span style='color:#8892A4;'>You Sent</span><span style='color:#E8F0FE;font-weight:700;'>{sendAmount:N2} {sendCurrency}</span></div>
        <div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);'><span style='color:#8892A4;'>Recipient</span><span style='color:#E8F0FE;font-weight:700;'>{recipientName}</span></div>
        <div style='display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);'><span style='color:#8892A4;'>Fee</span><span style='color:#00C896;font-weight:700;'>FREE</span></div>
        <div style='display:flex;justify-content:space-between;padding:12px 0;'><span style='color:#E8F0FE;font-weight:700;'>Recipient Gets</span><span style='color:#00C896;font-size:1.1rem;font-weight:800;'>{receiveAmount:N2} {receiveCurrency}</span></div>
      </div>
      <div style='background:rgba(0,212,255,0.08);border:1px solid rgba(0,212,255,0.2);border-radius:10px;padding:12px;text-align:center;margin-bottom:20px;'>
        <span style='color:#00D4FF;font-size:.875rem;'>🔵 Processing → Completes within 30 seconds</span>
      </div>
      <div style='text-align:center;'>
        <a href='http://localhost:4200/history' style='background:linear-gradient(135deg,#00D4FF,#0099CC);color:#000;font-weight:700;padding:12px 28px;border-radius:50px;text-decoration:none;display:inline-block;'>Track Transfer →</a>
      </div>
    </div>
    <div style='text-align:center;margin-top:20px;color:#8892A4;font-size:.75rem;'>© 2026 Paynexa Ltd. Reference: {referenceNumber}</div>
  </div>
</body></html>";
            await SendAsync(toEmail, firstName,
                $"Transfer Confirmation — {sendAmount:N2} {sendCurrency} → {receiveAmount:N2} {receiveCurrency}",
                html);
        }

        // ── 4. Transfer Completed ─────────────────────────────
        public async Task SendTransferCompletedAsync(
            string toEmail, string firstName,
            decimal receiveAmount, string receiveCurrency,
            string referenceNumber, string recipientName)
        {
            var html = $@"
<!DOCTYPE html><html><head><meta charset='utf-8'></head>
<body style='margin:0;padding:0;background:#0A1628;font-family:Arial,sans-serif;'>
  <div style='max-width:520px;margin:0 auto;padding:40px 20px;'>
    <div style='text-align:center;margin-bottom:28px;'>
      <h1 style='font-size:1.8rem;font-weight:900;color:#00D4FF;margin:0;'>Paynexa</h1>
    </div>
    <div style='background:#112240;border-radius:20px;padding:36px;border:1px solid rgba(255,255,255,0.1);'>
      <div style='text-align:center;margin-bottom:24px;'>
        <div style='font-size:3rem;margin-bottom:10px;'>🎉</div>
        <h2 style='color:#00C896;font-size:1.4rem;margin:0;'>Money Delivered!</h2>
        <p style='color:#8892A4;margin-top:8px;'>{recipientName} has received their money</p>
      </div>
      <div style='background:rgba(0,200,150,0.08);border:1px solid rgba(0,200,150,0.2);border-radius:14px;padding:24px;text-align:center;margin-bottom:24px;'>
        <div style='color:#8892A4;font-size:.85rem;'>Amount Delivered</div>
        <div style='color:#00C896;font-size:2rem;font-weight:900;margin:6px 0;'>{receiveAmount:N2} {receiveCurrency}</div>
        <div style='color:#8892A4;font-size:.8rem;'>Ref: <span style='color:#00D4FF;font-family:monospace;'>{referenceNumber}</span></div>
      </div>
      <div style='text-align:center;'>
        <a href='http://localhost:4200/send' style='background:linear-gradient(135deg,#00D4FF,#0099CC);color:#000;font-weight:700;padding:12px 28px;border-radius:50px;text-decoration:none;display:inline-block;'>Send Again →</a>
      </div>
    </div>
  </div>
</body></html>";
            await SendAsync(toEmail, firstName,
                $"✅ Transfer Complete — {recipientName} received {receiveAmount:N2} {receiveCurrency}",
                html);
        }

        // ── 5. Password Changed ───────────────────────────────
        public async Task SendPasswordChangedAsync(string toEmail, string firstName)
        {
            var html = $@"
<!DOCTYPE html><html><head><meta charset='utf-8'></head>
<body style='margin:0;padding:0;background:#0A1628;font-family:Arial,sans-serif;'>
  <div style='max-width:520px;margin:0 auto;padding:40px 20px;'>
    <div style='text-align:center;margin-bottom:28px;'>
      <h1 style='font-size:1.8rem;font-weight:900;color:#00D4FF;margin:0;'>Paynexa</h1>
    </div>
    <div style='background:#112240;border-radius:20px;padding:36px;border:1px solid rgba(255,255,255,0.1);'>
      <div style='text-align:center;margin-bottom:20px;'>
        <div style='font-size:2rem;margin-bottom:8px;'>🔐</div>
        <h2 style='color:#E8F0FE;font-size:1.2rem;margin:0;'>Password Changed Successfully</h2>
      </div>
      <p style='color:#8892A4;line-height:1.7;margin-bottom:18px;'>Hi {firstName}, your password was changed at <strong style='color:#E8F0FE;'>{DateTime.UtcNow:dd MMM yyyy, HH:mm} UTC</strong>.</p>
      <div style='background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.25);border-radius:10px;padding:12px;margin-bottom:20px;'>
        <p style='color:#F87171;margin:0;font-size:.875rem;'>⚠️ If you did not do this, contact us immediately at security@paynexa.com</p>
      </div>
      <div style='text-align:center;'>
        <a href='http://localhost:4200/login' style='background:linear-gradient(135deg,#00D4FF,#0099CC);color:#000;font-weight:700;padding:12px 28px;border-radius:50px;text-decoration:none;display:inline-block;'>Login to Account →</a>
      </div>
    </div>
  </div>
</body></html>";
            await SendAsync(toEmail, firstName, "Your Paynexa password was changed 🔐", html);
        }
    }
}