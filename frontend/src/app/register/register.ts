import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class RegisterComponent {
  firstName = '';
  lastName  = '';
  email     = '';
  phone     = '';
  country   = '';
  password  = '';
  showPass  = false;
  loading   = false;
  error     = '';

  countries = [
    'United Arab Emirates','India','Pakistan','Philippines',
    'Bangladesh','Nepal','Sri Lanka','United Kingdom',
    'United States','Canada','Australia','Germany',
    'France','Saudi Arabia','Qatar','Kuwait','Bahrain','Oman'
  ];

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    if (this.auth.isLoggedIn()) this.router.navigate(['/dashboard']);
  }

  register(): void {
    if (!this.firstName || !this.lastName || !this.email || !this.password) {
      this.error = 'Please fill in all required fields.';
      this.cdr.detectChanges();
      return;
    }
    if (this.password.length < 6) {
      this.error = 'Password must be at least 6 characters.';
      this.cdr.detectChanges();
      return;
    }
    this.loading = true;
    this.error   = '';
    this.cdr.detectChanges();

    this.auth.register({
      firstName:   this.firstName,
      lastName:    this.lastName,
      email:       this.email,
      password:    this.password,
      phoneNumber: this.phone,
      country:     this.country
    }).subscribe({
      next: () => {
        this.loading = false;
        this.cdr.detectChanges();
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        this.error   = err.error?.message || 'Registration failed. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }
}