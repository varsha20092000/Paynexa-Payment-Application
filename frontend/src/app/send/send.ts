import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-send',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './send.html',
  styleUrl: './send.css'
})
export class SendComponent implements OnInit {
  apiUrl = 'https://localhost:7251';
  step = 1;

  // Step 1 - Amount
  sendAmount  = 1000;
  sendCurrency = 'USD';
  receiveCurrency = 'AED';
  rates: any[] = [];

  currencies = [
    { code: 'AED', flag: '🇦🇪', name: 'UAE Dirham' },
    { code: 'INR', flag: '🇮🇳', name: 'Indian Rupee' },
    { code: 'PKR', flag: '🇵🇰', name: 'Pakistani Rupee' },
    { code: 'PHP', flag: '🇵🇭', name: 'Philippine Peso' },
    { code: 'BDT', flag: '🇧🇩', name: 'Bangladeshi Taka' },
    { code: 'GBP', flag: '🇬🇧', name: 'British Pound' },
    { code: 'EUR', flag: '🇪🇺', name: 'Euro' }
  ];

  // Step 2 - Recipient
  recipients: any[] = [];
  selectedRecipient: any = null;
  showAddRecipient = false;
  newRecipient = { fullName: '', country: '', bankName: '', accountNumber: '', iban: '', deliveryMethod: 'Bank Transfer' };
  countries = ['United Arab Emirates','India','Pakistan','Philippines','Bangladesh','Nepal','Sri Lanka','United Kingdom','United States','Canada','Australia','Germany','France','Saudi Arabia','Qatar','Kuwait'];
  deliveryMethods = ['Bank Transfer', 'Mobile Wallet', 'Cash Pickup'];

  // Step 3 - Review
  loading  = false;
  error    = '';
  result: any = null;

  constructor(private http: HttpClient, public auth: AuthService, private router: Router) {}

  ngOnInit(): void {
    this.loadRates();
    this.loadRecipients();
  }

  loadRates(): void {
    this.http.get(this.apiUrl + '/api/ExchangeRate/all')
      .subscribe((data: any) => { this.rates = data as any[]; });
  }

  loadRecipients(): void {
    this.http.get(this.apiUrl + '/api/Recipient')
      .subscribe((data: any) => { this.recipients = data as any[]; });
  }

  getRate(): number {
    const r = this.rates.find((x: any) => x.currency === this.receiveCurrency);
    return r ? r.rate : 0;
  }

  getReceiveAmount(): number {
    return +(this.sendAmount * this.getRate()).toFixed(2);
  }

  getCurrencyFlag(code: string): string {
    const c = this.currencies.find(x => x.code === code);
    return c ? c.flag : '';
  }

  goStep(n: number): void { this.step = n; window.scrollTo({ top: 0, behavior: 'smooth' }); }

  selectRecipient(r: any): void {
    this.selectedRecipient = r;
    this.showAddRecipient  = false;
  }

  saveNewRecipient(): void {
    if (!this.newRecipient.fullName || !this.newRecipient.country) {
      this.error = 'Full name and country are required.'; return;
    }
    this.http.post(this.apiUrl + '/api/Recipient', this.newRecipient)
      .subscribe({
        next: (r: any) => {
          this.recipients.push(r);
          this.selectedRecipient = r;
          this.showAddRecipient  = false;
          this.error = '';
        },
        error: () => { this.error = 'Could not save recipient.'; }
      });
  }

  confirmTransfer(): void {
    this.loading = true;
    this.error   = '';
    const body = {
      sendAmount: this.sendAmount,
      sendCurrency: this.sendCurrency,
      receiveCurrency: this.receiveCurrency
    };
    this.http.post(this.apiUrl + '/api/Transfer', body)
      .subscribe({
        next: (res: any) => {
          this.result  = res;
          this.loading = false;
          this.step    = 4;
          window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        error: () => {
          this.error   = 'Transfer failed. Make sure .NET API is running!';
          this.loading = false;
        }
      });
  }
}