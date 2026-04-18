import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class DashboardComponent implements OnInit {
  apiUrl = 'https://localhost:7251';
  transfers: any[] = [];
  loading = true;
  user: any;

  get recentTransfers() { return this.transfers.slice(0, 5); }
  get totalSent() { return this.transfers.reduce((s, t) => s + (t.sendAmount || 0), 0).toFixed(2); }
  get completedCount() { return this.transfers.filter(t => t.status === 'Completed').length; }

  constructor(
    private http: HttpClient,
    public auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.user = this.auth.getCurrentUser();
    this.loadTransfers();
  }

  loadTransfers(): void {
    this.http.get(this.apiUrl + '/api/Transfer')
      .subscribe({
        next: (data: any) => {
          this.transfers = data as any[];
          this.loading   = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  getStatusClass(status: string): string {
    const map: any = {
      'Completed':  'status-done',
      'Processing': 'status-processing',
      'Failed':     'status-failed'
    };
    return map[status] || 'status-processing';
  }
}