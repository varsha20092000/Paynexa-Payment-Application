import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  email    = '';
  password = '';
  loading  = false;
  error    = '';
  showPass = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    if (this.auth.isLoggedIn()) this.router.navigate(['/dashboard']);
  }

  login(): void {
    if (!this.email || !this.password) {
      this.error = 'Please enter your email and password.';
      this.cdr.detectChanges();
      return;
    }
    this.loading = true;
    this.error   = '';
    this.cdr.detectChanges();

    this.auth.login({ email: this.email, password: this.password })
      .subscribe({
        next: () => {
          this.loading = false;
          this.cdr.detectChanges();
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.loading = false;
          this.error   = err.error?.message || 'Invalid email or password.';
          this.cdr.detectChanges();
        }
      });
  }
}