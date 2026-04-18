import { Component, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule, DecimalPipe, NgClass } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';
import { ChatComponent } from '../chat/chat';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, CommonModule, DecimalPipe, NgClass, RouterLink, ChatComponent],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class HomeComponent {
  apiUrl = 'https://localhost:7251';
  sendAmount: number = 1000;
  sendCurrency: string = 'USD';
  receiveCurrency: string = 'AED';
  result: any = null;
  loading: boolean = false;
  error: string = '';
  rates: any[] = [];
activeLink = '';
setActive(link: string): void { this.activeLink = link; this.cdr.detectChanges(); }
  currencies = [
    { code: 'AED', flag: '🇦🇪', name: 'United Arab Emirates' },
    { code: 'INR', flag: '🇮🇳', name: 'India' },
    { code: 'PKR', flag: '🇵🇰', name: 'Pakistan' },
    { code: 'PHP', flag: '🇵🇭', name: 'Philippines' },
    { code: 'BDT', flag: '🇧🇩', name: 'Bangladesh' },
    { code: 'GBP', flag: '🇬🇧', name: 'United Kingdom' },
    { code: 'EUR', flag: '🇪🇺', name: 'Europe' }
  ];

  corridors = [
    { flag: '🇮🇳', name: 'India' },    { flag: '🇵🇭', name: 'Philippines' },
    { flag: '🇵🇰', name: 'Pakistan' }, { flag: '🇧🇩', name: 'Bangladesh' },
    { flag: '🇳🇵', name: 'Nepal' },    { flag: '🇱🇰', name: 'Sri Lanka' },
    { flag: '🇪🇬', name: 'Egypt' },    { flag: '🇯🇴', name: 'Jordan' },
    { flag: '🇲🇦', name: 'Morocco' },  { flag: '🇳🇬', name: 'Nigeria' },
    { flag: '🇬🇭', name: 'Ghana' },    { flag: '🇰🇪', name: 'Kenya' },
    { flag: '🇬🇧', name: 'UK' },       { flag: '🇩🇪', name: 'Germany' },
    { flag: '🇫🇷', name: 'France' },   { flag: '🇨🇦', name: 'Canada' },
    { flag: '🇦🇺', name: 'Australia' },{ flag: '🇮🇩', name: 'Indonesia' },
    { flag: '🇲🇽', name: 'Mexico' },   { flag: '🇧🇷', name: 'Brazil' }
  ];

  features = [
    { icon: '⚡', iconClass: 'fi-cyan',   title: 'Instant Transfers',     desc: 'Send money in seconds to bank accounts, mobile wallets, and cash pickup locations. Real-time processing 24/7.' },
    { icon: '📈', iconClass: 'fi-purple', title: 'Best Exchange Rates',    desc: 'We partner with global banks to offer rates that beat traditional money exchanges by up to 8x.' },
    { icon: '🔒', iconClass: 'fi-gold',   title: 'Bank-Level Security',    desc: '256-bit encryption, biometric authentication, and real-time fraud detection.' },
    { icon: '📱', iconClass: 'fi-green',  title: 'Mobile Wallet Delivery', desc: 'Send directly to GCash, bKash, JazzCash, Paytm, and 50+ mobile wallets.' },
    { icon: '🔁', iconClass: 'fi-red',    title: 'Recurring Transfers',    desc: 'Schedule automatic monthly transfers to support your family.' },
    { icon: '🏢', iconClass: 'fi-blue',   title: 'Business Payments',      desc: 'Bulk payroll, supplier payments, and treasury management for businesses.' }
  ];

  steps = [
    { num: '01', title: 'Create Your Free Account', desc: 'Sign up in under 2 minutes with just your email.' },
    { num: '02', title: 'Add Recipient Details',    desc: 'Enter bank account, IBAN, mobile wallet, or cash pickup point.' },
    { num: '03', title: 'Pay & Track in Real-Time', desc: 'Pay via card or bank transfer. Track your transfer live.' }
  ];

  testimonials = [
    { text: 'I used to pay $25 in fees to send money back home. With Paynexa it\'s free and arrives in minutes.',  name: 'Maria Reyes',  loc: 'Dubai → Manila',  initials: 'MR', avatarStyle: 'background:rgba(124,58,237,.15);color:#A78BFA;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.9rem;flex-shrink:0;' },
    { text: 'The exchange rate is so much better than any exchange counter. I save 4% on every transfer.',         name: 'Rajesh Kumar', loc: 'London → Mumbai', initials: 'RK', avatarStyle: 'background:rgba(0,212,255,.12);color:#00D4FF;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.9rem;flex-shrink:0;' },
    { text: 'Paynexa saved us over $12,000 in fees last year. The bulk transfer feature is a game changer.',       name: 'Ahmed Malik',  loc: 'UAE → Pakistan',  initials: 'AM', avatarStyle: 'background:rgba(245,166,35,.12);color:#F5A623;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.9rem;flex-shrink:0;' }
  ];

  trustItems = [
    { icon: '🏛️', title: 'FCA Regulated',   desc: 'UK Financial Conduct Authority licensed money service business.' },
    { icon: '🔒', title: 'PCI DSS Level 1', desc: 'Highest level of payment card industry data security standard.' },
    { icon: '🛡️', title: 'AML Compliant',   desc: 'Full anti-money laundering screening on every transaction.' },
    { icon: '💰', title: 'Funds Protected',  desc: 'Customer funds held in segregated accounts at tier-1 banks.' }
  ];

  constructor(
    private http: HttpClient,
    public auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.loadRates();
  }

  loadRates(): void {
    this.http.get(this.apiUrl + '/api/ExchangeRate/all')
      .subscribe({
        next: (data: any) => {
          this.rates = data as any[];
          this.cdr.detectChanges();
        },
        error: () => {}
      });
  }

  getRate(): number {
    const r = this.rates.find((x: any) => x.currency === this.receiveCurrency);
    return r ? r.rate : 0;
  }

  getReceiveAmount(): number {
    return +(this.sendAmount * this.getRate()).toFixed(2);
  }

  getFlag(): string {
    const c = this.currencies.find(x => x.code === this.receiveCurrency);
    return c ? c.flag : '';
  }

  getCurrencyFlag(code: string): string {
    const c = this.currencies.find(x => x.code === code);
    return c ? c.flag : '';
  }

  selectRate(currency: string): void {
    this.receiveCurrency = currency;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  sendMoney(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/register']);
      return;
    }
    this.loading = true;
    this.error   = '';
    this.result  = null;
    this.cdr.detectChanges();

    this.http.post(this.apiUrl + '/api/Transfer', {
      sendAmount:      this.sendAmount,
      sendCurrency:    this.sendCurrency,
      receiveCurrency: this.receiveCurrency
    }).subscribe({
      next: (res: any) => {
        this.result  = res;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error   = 'Transfer failed. Make sure .NET API is running!';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }
}