import { Component, ChangeDetectorRef, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  time: string;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.html',
  styleUrl: './chat.css'
})
export class ChatComponent implements AfterViewChecked {
  @ViewChild('msgBox') msgBox!: ElementRef;

  isOpen   = false;
  msgs: Message[] = [];
  input    = '';
  loading  = false;
  private doScroll = false;

  // ── Smart answers database — no API key needed ──
  private smartAnswers: { keys: string[]; answer: string }[] = [
    {
      keys: ['exchange rate', 'rate', 'rates', 'how much', 'currency', 'aed', 'inr', 'pkr', 'php', 'bdt', 'gbp', 'eur', 'conversion'],
      answer: `💱 **Today's Exchange Rates** (per 1 USD):\n\n🇦🇪 AED — 3.675\n🇮🇳 INR — 83.12\n🇵🇰 PKR — 278.5\n🇵🇭 PHP — 56.8\n🇧🇩 BDT — 109.7\n🇬🇧 GBP — 0.786\n🇪🇺 EUR — 0.918\n\nAll rates are live and updated every minute. Zero markup!`
    },
    {
      keys: ['send money', 'how to send', 'transfer', 'how do i send', 'sending'],
      answer: `💸 **How to Send Money on Paynexa:**\n\n1️⃣ Register or Login at the top right\n2️⃣ Go to the homepage calculator\n3️⃣ Enter the amount you want to send\n4️⃣ Select destination currency\n5️⃣ Click "Send Now — It's Free"\n6️⃣ Add recipient details\n7️⃣ Review and confirm\n\nYou get a reference number like PNX-12345678 instantly!`
    },
    {
      keys: ['fee', 'fees', 'charge', 'cost', 'free', 'hidden'],
      answer: `🎉 **Paynexa is completely FREE!**\n\nTransfer fee: $0.00\nHidden charges: None\nMarkup on rates: Zero\n\nWe make money through volume partnerships with banks — not by charging you fees. Your family gets 100% of what you send!`
    },
    {
      keys: ['processing', 'status', 'pending', 'completed', 'delivered', 'how long', 'when will'],
      answer: `⏳ **Transfer Status Explained:**\n\n🔵 Processing — Your transfer is being verified (usually 1-5 minutes)\n✅ Completed — Money delivered to recipient\n❌ Failed — Something went wrong, contact support\n\nDelivery speeds:\n• Bank Transfer: Instant to 24 hours\n• Mobile Wallet: Under 5 minutes\n• Cash Pickup: 30 minutes\n\nCheck your history page for live status!`
    },
    {
      keys: ['forgot password', 'reset password', 'cant login', 'lost password', 'password reset'],
      answer: `🔑 **Reset Your Password:**\n\n1️⃣ Go to the Login page\n2️⃣ Click "Forgot password?" link\n3️⃣ Enter your email address\n4️⃣ Check your email for the reset link\n5️⃣ Click the link and set a new password\n\nOr go directly to: paynexa.com/forgot-password`
    },
    {
      keys: ['change password', 'update password', 'new password'],
      answer: `🔐 **Change Your Password:**\n\n1️⃣ Click your name in the top navbar\n2️⃣ Go to Profile page\n3️⃣ Scroll down to "Change Password" section\n4️⃣ Enter current password and new password\n5️⃣ Click "Update Password"\n\nYour password is secured with BCrypt encryption!`
    },
    {
      keys: ['register', 'sign up', 'create account', 'new account', 'join'],
      answer: `📝 **Create Your Free Paynexa Account:**\n\n1️⃣ Click "Get Started" or go to /register\n2️⃣ Enter your first name, last name\n3️⃣ Enter your email and password\n4️⃣ Optionally add phone and country\n5️⃣ Click "Create Free Account"\n\nYou are instantly logged in and can start sending money right away! 🎉`
    },
    {
      keys: ['login', 'sign in', 'log in', 'access account'],
      answer: `🔓 **Sign In to Paynexa:**\n\n1️⃣ Click "Sign In" in the top navbar\n2️⃣ Enter your email address\n3️⃣ Enter your password\n4️⃣ Click "Sign In Securely"\n\nForgot your password? Click "Forgot password?" on the login page.`
    },
    {
      keys: ['recipient', 'add recipient', 'save recipient', 'beneficiary', 'who to send'],
      answer: `👤 **Managing Recipients:**\n\nWhen you send money, you can:\n• Select a saved recipient from your list\n• Add a new recipient on the spot\n\nFor each recipient you can save:\n• Full name and country\n• Bank name and account number\n• IBAN number\n• Delivery method (Bank/Mobile/Cash)\n\nSaved recipients appear automatically next time you send!`
    },
    {
      keys: ['history', 'past transfer', 'transaction', 'previous', 'old transfer'],
      answer: `📋 **View Your Transfer History:**\n\n1️⃣ Click "History" in the navbar\n2️⃣ See all your past transfers\n3️⃣ Search by reference number or currency\n4️⃣ Filter by status (Processing/Completed/Failed)\n\nEach transfer shows:\n• Reference number (PNX-XXXXXXXX)\n• Amount sent and received\n• Exchange rate used\n• Current status and date`
    },
    {
      keys: ['dashboard', 'home', 'overview', 'stats', 'summary'],
      answer: `📊 **Your Paynexa Dashboard:**\n\nYour dashboard at /dashboard shows:\n• 💰 Total amount sent (all time)\n• 📬 Total number of transfers\n• ✅ Completed transfers count\n• 💸 Fees saved (always $0!)\n• 🕐 Your 5 most recent transfers\n• Quick links to Send, History, Rates, Profile`
    },
    {
      keys: ['profile', 'account', 'settings', 'edit', 'update name', 'phone', 'country'],
      answer: `👤 **Your Profile Settings:**\n\nGo to /profile to:\n• Update your first and last name\n• Add/change phone number\n• Update your country\n• Change your password\n\nClick your name in the top navbar to go to profile. Your email cannot be changed for security reasons.`
    },
    {
      keys: ['security', 'safe', 'secure', 'encrypted', 'hack', 'protect'],
      answer: `🔒 **Paynexa Security Features:**\n\n✅ JWT token authentication\n✅ BCrypt password hashing\n✅ 256-bit SSL encryption\n✅ FCA Licensed (UK regulated)\n✅ PCI DSS Level 1 compliant\n✅ Anti-Money Laundering (AML) screening\n✅ Funds held in segregated bank accounts\n\nYour money and data are fully protected!`
    },
    {
      keys: ['country', 'countries', 'where', 'destination', 'available', 'support'],
      answer: `🌍 **Supported Countries:**\n\nPaynexa supports transfers to 150+ countries including:\n🇦🇪 UAE  🇮🇳 India  🇵🇰 Pakistan  🇵🇭 Philippines\n🇧🇩 Bangladesh  🇳🇵 Nepal  🇱🇰 Sri Lanka\n🇬🇧 UK  🇩🇪 Germany  🇫🇷 France  🇨🇦 Canada\n🇦🇺 Australia  🇸🇦 Saudi Arabia  🇶🇦 Qatar\n\nAnd many more! If your destination is not listed, contact support.`
    },
    {
      keys: ['contact', 'support', 'help', 'problem', 'issue', 'complaint'],
      answer: `📞 **Contact Paynexa Support:**\n\n💬 Live Chat: You're using it right now!\n📧 Email: support@paynexa.com\n📱 WhatsApp: +971 50 000 0000\n🕐 Available: 24/7\n\nFor urgent transfer issues, always quote your reference number (PNX-XXXXXXXX) from your history page.`
    },
    {
      keys: ['mobile wallet', 'gcash', 'bkash', 'jazzcash', 'paytm', 'wallet'],
      answer: `📱 **Supported Mobile Wallets:**\n\n🇵🇭 GCash (Philippines)\n🇧🇩 bKash (Bangladesh)\n🇵🇰 JazzCash & Easypaisa (Pakistan)\n🇮🇳 Paytm & PhonePe (India)\n🇰🇪 M-Pesa (Kenya)\n\nAnd 50+ more! Select "Mobile Wallet" as delivery method when adding a recipient.`
    },
    {
      keys: ['cash', 'cash pickup', 'collect', 'pickup'],
      answer: `💵 **Cash Pickup Option:**\n\nRecipients can collect cash at 200,000+ locations worldwide!\n\n• No bank account needed\n• Ready within 30 minutes\n• Available 24/7 at partner locations\n• Recipient just needs their ID\n\nSelect "Cash Pickup" as delivery method when sending.`
    },
    {
      keys: ['hello', 'hi', 'hey', 'hola', 'good morning', 'good evening', 'how are you', 'what can you do'],
      answer: `👋 **Hello! I'm Paynexa AI!**\n\nI can help you with:\n💱 Exchange rates and fees\n💸 How to send money\n📋 Transfer status questions\n🔑 Account and password issues\n🌍 Supported countries\n📱 Mobile wallets and cash pickup\n\nJust type your question or click one of the quick buttons below!`
    }
  ];

  constructor(private cdr: ChangeDetectorRef) {}

  ngAfterViewChecked() {
    if (this.doScroll && this.msgBox) {
      this.msgBox.nativeElement.scrollTop = this.msgBox.nativeElement.scrollHeight;
      this.doScroll = false;
    }
  }

  now() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.isOpen && this.msgs.length === 0) {
      this.msgs.push({
        role: 'assistant',
        content: '👋 Hi! I\'m Paynexa AI Assistant. I can answer questions about exchange rates, sending money, transfer status, your account, and more!\n\nWhat can I help you with today?',
        time: this.now()
      });
      this.doScroll = true;
    }
    this.cdr.detectChanges();
  }

  quick(q: string) {
    this.input = q;
    this.send();
  }

  send() {
    const text = this.input.trim();
    if (!text || this.loading) return;

    this.msgs.push({ role: 'user', content: text, time: this.now() });
    this.input    = '';
    this.loading  = true;
    this.doScroll = true;
    this.cdr.detectChanges();

    // Simulate typing delay for natural feel
    setTimeout(() => {
      const answer = this.findAnswer(text.toLowerCase());
      this.msgs.push({ role: 'assistant', content: answer, time: this.now() });
      this.loading  = false;
      this.doScroll = true;
      this.cdr.detectChanges();
    }, 600 + Math.random() * 400);
  }

  private findAnswer(q: string): string {
    // Find best matching answer by keyword score
    let bestScore  = 0;
    let bestAnswer = '';

    for (const item of this.smartAnswers) {
      let score = 0;
      for (const key of item.keys) {
        if (q.includes(key)) score += key.length; // longer matches score higher
      }
      if (score > bestScore) {
        bestScore  = score;
        bestAnswer = item.answer;
      }
    }

    if (bestScore > 0) return bestAnswer;

    // Default fallback
    return `🤔 I'm not sure about that specific question, but here's what I can help with:\n\n💱 Exchange rates — ask "What are the rates?"\n💸 Sending money — ask "How do I send money?"\n⏳ Transfer status — ask "Why is it processing?"\n🔑 Password — ask "How do I reset my password?"\n📞 Support — ask "How do I contact support?"\n\nTry one of the quick buttons below, or rephrase your question!`;
  }

  onKey(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
  }
}