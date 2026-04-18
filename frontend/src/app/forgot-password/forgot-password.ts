import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPasswordComponent {
  apiUrl = 'https://localhost:7251';

  // Steps: 1=enter email, 2=enter OTP, 3=new password, 4=success
  step = 1;

  email       = '';
  otp         = '';
  otpDigits   = ['', '', '', '', '', ''];
  newPassword = '';
  confirmPass = '';
  showPass    = false;

  loading = false;
  error   = '';
  timer   = 0;
  private timerInterval: any;

  constructor(
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // ── STEP 1: Send OTP ──────────────────────────────
  sendOtp(): void {
    if (!this.email) {
      this.error = 'Please enter your email address.';
      this.cdr.detectChanges();
      return;
    }
    this.loading = true;
    this.error   = '';
    this.cdr.detectChanges();

    this.http.post(this.apiUrl + '/api/otp/send', { email: this.email })
      .subscribe({
        next: () => {
          this.loading = false;
          this.step    = 2;
          this.startTimer();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.loading = false;
          this.error   = err.error?.message || 'Failed to send OTP. Please try again.';
          this.cdr.detectChanges();
        }
      });
  }

  // ── OTP input handling ────────────────────────────
  onOtpInput(index: number, event: any): void {
    const val = event.target.value.replace(/\D/g, '').slice(0, 1);
    this.otpDigits[index] = val;

    if (val && index < 5) {
      const next = document.getElementById('otp-' + (index + 1));
      next?.focus();
    }
    this.otp = this.otpDigits.join('');
    this.cdr.detectChanges();
  }

  onOtpKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Backspace' && !this.otpDigits[index] && index > 0) {
      const prev = document.getElementById('otp-' + (index - 1));
      prev?.focus();
    }
  }

  onOtpPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      pasted.split('').forEach((d, i) => { this.otpDigits[i] = d; });
      this.otp = this.otpDigits.join('');
      this.cdr.detectChanges();
    }
  }

  // ── STEP 2: Verify OTP ────────────────────────────
  verifyOtp(): void {
    if (this.otp.length !== 6) {
      this.error = 'Please enter the complete 6-digit OTP.';
      this.cdr.detectChanges();
      return;
    }
    this.loading = true;
    this.error   = '';
    this.cdr.detectChanges();

    // Just verify by moving to step 3 — actual verify happens on password submit
    setTimeout(() => {
      this.loading = false;
      this.step    = 3;
      this.cdr.detectChanges();
    }, 500);
  }

  // ── STEP 3: Reset Password ────────────────────────
  resetPassword(): void {
    if (!this.newPassword || !this.confirmPass) {
      this.error = 'Please fill in both password fields.';
      this.cdr.detectChanges();
      return;
    }
    if (this.newPassword.length < 6) {
      this.error = 'Password must be at least 6 characters.';
      this.cdr.detectChanges();
      return;
    }
    if (this.newPassword !== this.confirmPass) {
      this.error = 'Passwords do not match.';
      this.cdr.detectChanges();
      return;
    }

    this.loading = true;
    this.error   = '';
    this.cdr.detectChanges();

    this.http.post(this.apiUrl + '/api/otp/verify', {
      email:       this.email,
      otp:         this.otp,
      newPassword: this.newPassword
    }).subscribe({
      next: () => {
        this.loading = false;
        this.step    = 4;
        clearInterval(this.timerInterval);
        this.cdr.detectChanges();
        // Redirect to login after 3 seconds
        setTimeout(() => this.router.navigate(['/login']), 3000);
      },
      error: (err) => {
        this.loading = false;
        this.error   = err.error?.message || 'Invalid OTP. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }

  // ── Resend OTP ────────────────────────────────────
  resendOtp(): void {
    if (this.timer > 0) return;
    this.otpDigits = ['', '', '', '', '', ''];
    this.otp       = '';
    this.error     = '';
    this.sendOtp();
  }

  private startTimer(): void {
    this.timer = 60;
    clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      this.timer--;
      this.cdr.detectChanges();
      if (this.timer <= 0) clearInterval(this.timerInterval);
    }, 1000);
  }

  get otpComplete(): boolean { return this.otp.length === 6; }
}