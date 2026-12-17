import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedTab = signal<string>('All');
  readonly viewMode = signal<'table' | 'cards'>('table');
  readonly statusTabs = ['All', 'Running', 'Scheduled', 'Completed', 'Cancelled'];

  readonly filteredBatches = computed(() => {
    const batches = this.summary()?.batches ?? [];
    const tab = this.selectedTab();
    if (tab === 'All') return batches;
    return batches.filter((b) => b.status === tab);
  });

  readonly seatTotals = computed(() => {
    const openBatches = (this.summary()?.batches ?? []).filter(
      (b) => b.status === 'Running' || b.status === 'Scheduled'
    );
    const occupied = openBatches.reduce((sum, b) => sum + b.enrolledCount, 0);
    const capacity = openBatches.reduce((sum, b) => sum + b.capacity, 0);
    const remaining = openBatches.reduce((sum, b) => sum + b.remainingSeats, 0);
    const fullCount = openBatches.filter((b) => b.remainingSeats === 0).length;
    const rate = capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;
    return { occupied, capacity, remaining, fullCount, rate };
  });

  readonly modeBreakdown = computed(() => {
    const batches = this.summary()?.batches ?? [];
    const total = batches.length;
    const countMode = (mode: string) => batches.filter((b) => b.mode === mode).length;
    const items = [
      { label: 'Classroom', count: countMode('Classroom'), icon: 'bi-building', tone: 'slate' },
      { label: 'Online', count: countMode('Online'), icon: 'bi-laptop', tone: 'blue' },
      { label: 'Hybrid', count: countMode('Hybrid'), icon: 'bi-diagram-3', tone: 'teal' },
    ];
    return items.map((item) => ({
      ...item,
      pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
    }));
  });

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load dashboard summary.').message);
        this.loading.set(false);
      },
    });
  }

  utilizationPercent(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }
}
