import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule, CommonModule, RouterLink],
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class ProfileComponent implements OnInit {
  apiUrl = 'https://localhost:7251';

  // Profile form
  firstName   = '';
  lastName    = '';
  email       = '';
  phone       = '';
  country     = '';
  saving      = false;
  saveSuccess = false;
  saveError   = '';

  // Password form
  oldPassword  = '';
  newPassword  = '';
  confirmPass  = '';
  changingPass = false;
  passSuccess  = false;
  passError    = '';

  showOld  = false;
  showNew  = false;
  showConf = false;

  countries = [
    'United Arab Emirates','India','Pakistan','Philippines',
    'Bangladesh','Nepal','Sri Lanka','United Kingdom',
    'United States','Canada','Australia','Germany',
    'France','Saudi Arabia','Qatar','Kuwait','Bahrain','Oman'
  ];

  constructor(private http: HttpClient, public auth: AuthService) {}

  ngOnInit(): void {
    // Load fresh user data from API
    this.http.get<any>(this.apiUrl + '/api/auth/me').subscribe({
      next: (user) => {
        this.firstName = user.firstName;
        this.lastName  = user.lastName;
        this.email     = user.email;
        this.phone     = user.phoneNumber || '';
        this.country   = user.country || '';
      },
      error: () => {
        // Fall back to cached user
        const u = this.auth.getCurrentUser();
        if (u) {
          this.firstName = u.firstName;
          this.lastName  = u.lastName;
          this.email     = u.email;
        }
      }
    });
  }

  saveProfile(): void {
    if (!this.firstName || !this.lastName) {
      this.saveError = 'First name and last name are required.'; return;
    }
    this.saving     = true;
    this.saveError  = '';
    this.saveSuccess = false;

    this.http.put<any>(this.apiUrl + '/api/auth/profile', {
      firstName:   this.firstName,
      lastName:    this.lastName,
      phoneNumber: this.phone,
      country:     this.country
    }).subscribe({
      next: (res) => {
        // Update stored token and user
        localStorage.setItem('paynexa_token', res.token);
        localStorage.setItem('paynexa_user', JSON.stringify({
          userId:    res.userId,
          firstName: res.firstName,
          lastName:  res.lastName,
          email:     res.email
        }));
        this.saving      = false;
        this.saveSuccess = true;
        setTimeout(() => this.saveSuccess = false, 3000);
      },
      error: (err) => {
        this.saving    = false;
        this.saveError = err.error?.message || 'Failed to save profile.';
      }
    });
  }

  changePassword(): void {
    if (!this.oldPassword || !this.newPassword || !this.confirmPass) {
      this.passError = 'All password fields are required.'; return;
    }
    if (this.newPassword !== this.confirmPass) {
      this.passError = 'New passwords do not match.'; return;
    }
    if (this.newPassword.length < 6) {
      this.passError = 'New password must be at least 6 characters.'; return;
    }

    this.changingPass = true;
    this.passError    = '';
    this.passSuccess  = false;

    this.http.post(this.apiUrl + '/api/auth/change-password', {
      oldPassword: this.oldPassword,
      newPassword: this.newPassword
    }).subscribe({
      next: () => {
        this.changingPass = false;
        this.passSuccess  = true;
        this.oldPassword  = '';
        this.newPassword  = '';
        this.confirmPass  = '';
        setTimeout(() => this.passSuccess = false, 3000);
      },
      error: (err) => {
        this.changingPass = false;
        this.passError    = err.error?.message || 'Failed to change password.';
      }
    });
  }
}