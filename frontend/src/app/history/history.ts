import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './history.html',
  styleUrl: './history.css'
})
export class HistoryComponent implements OnInit {
  apiUrl = 'https://localhost:7251';
  transfers: any[] = [];
  filtered:  any[] = [];
  loading  = true;
  search   = '';
  filterStatus = 'All';
  statuses = ['All', 'Processing', 'Completed', 'Failed'];

  get totalSent(): number {
    return this.transfers.reduce((s, t) => s + (t.sendAmount || 0), 0);
  }

  constructor(
    private http: HttpClient,
    public auth: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void { this.loadTransfers(); }

  loadTransfers(): void {
    this.http.get(this.apiUrl + '/api/Transfer')
      .subscribe({
        next: (data: any) => {
          this.transfers = data as any[];
          this.filtered  = this.transfers;
          this.loading   = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        }
      });
  }

  applyFilter(): void {
    this.filtered = this.transfers.filter(t => {
      const matchSearch = !this.search ||
        t.referenceNumber?.toLowerCase().includes(this.search.toLowerCase()) ||
        t.receiveCurrency?.toLowerCase().includes(this.search.toLowerCase());
      const matchStatus = this.filterStatus === 'All' || t.status === this.filterStatus;
      return matchSearch && matchStatus;
    });
    this.cdr.detectChanges();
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