import { Component, OnInit } from '@angular/core';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
})
export class DashboardComponent implements OnInit {
  summary: DashboardSummary | null = null;
  loading = true;
  errorMessage: string | null = null;
  selectedTab = 'All';
  readonly statusTabs = ['All', 'Running', 'Scheduled', 'Completed'];

  constructor(private dashboardService: DashboardService) {}

  get filteredBatches(): Batch[] {
    const batches = this.summary ? this.summary.batches : [];
    if (this.selectedTab === 'All') return batches;
    return batches.filter((b) => b.status === this.selectedTab);
  }

  get seatTotals(): {
    occupied: number;
    capacity: number;
    remaining: number;
    fullCount: number;
    rate: number;
  } {
    const batches = this.summary ? this.summary.batches : [];
    const openBatches = batches.filter(
      (b) => b.status === 'Running' || b.status === 'Scheduled'
    );
    const occupied = openBatches.reduce((sum, b) => sum + b.enrolledCount, 0);
    const capacity = openBatches.reduce((sum, b) => sum + b.capacity, 0);
    const remaining = openBatches.reduce((sum, b) => sum + b.remainingSeats, 0);
    const fullCount = openBatches.filter((b) => b.remainingSeats === 0).length;
    const rate = capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;
    return { occupied, capacity, remaining, fullCount, rate };
  }

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load dashboard summary.').message;
        this.loading = false;
      },
    });
  }

  utilizationPercent(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }
}
