import { Component, NgZone, OnDestroy, OnInit } from '@angular/core';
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
export class DashboardComponent implements OnInit, OnDestroy {
  summary: DashboardSummary | null = null;
  loading = true;
  errorMessage: string | null = null;
  quickSearch = '';
  selectedTab = 'All';
  readonly statusTabs = ['All', 'Running', 'Scheduled', 'Completed'];
  greeting = this.computeGreeting();
  private greetingTimer?: ReturnType<typeof setInterval>;

  constructor(
    private dashboardService: DashboardService,
    private ngZone: NgZone
  ) {}

  get filteredBatches(): Batch[] {
    const batches = this.summary ? this.summary.batches : [];
    const q = this.quickSearch.trim().toLowerCase();
    return batches.filter((b) => {
      const statusOk = this.selectedTab === 'All' || b.status === this.selectedTab;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        b.batchCode.toLowerCase().includes(q) ||
        b.courseTitle.toLowerCase().includes(q) ||
        b.trainerName.toLowerCase().includes(q) ||
        b.mode.toLowerCase().includes(q)
      );
    });
  }

  get highlightCohorts(): Batch[] {
    const batches = this.filteredBatches;
    const active = batches.filter((b) => b.status === 'Running' || b.status === 'Scheduled');
    return (active.length > 0 ? active : batches).slice(0, 3);
  }

  get attentionBatches(): Batch[] {
    return [...this.filteredBatches]
      .sort((a, b) => a.remainingSeats - b.remainingSeats || b.waitlistedCount - a.waitlistedCount)
      .slice(0, 4);
  }

  get seatSummary(): { occupied: number; capacity: number; rate: number } {
    const batches = this.summary ? this.summary.batches : [];
    const open = batches.filter((b) => b.status === 'Running' || b.status === 'Scheduled');
    const occupied = open.reduce((sum, b) => sum + b.enrolledCount, 0);
    const capacity = open.reduce((sum, b) => sum + b.capacity, 0);
    const rate = capacity > 0 ? Math.min(100, Math.round((occupied / capacity) * 100)) : 0;
    return { occupied, capacity, rate };
  }

  get totalRecords(): number {
    if (!this.summary) return 0;
    return this.summary.totalCourses + this.summary.totalStudents + this.summary.totalEnrolments;
  }

  ngOnInit(): void {
    this.greeting = this.computeGreeting();
    // Run the periodic boundary check outside Angular so idle polling stays invisible to stability checks.
    this.ngZone.runOutsideAngular(() => {
      this.greetingTimer = setInterval(() => {
        const nextGreeting = this.computeGreeting();
        if (nextGreeting !== this.greeting) {
          this.ngZone.run(() => {
            this.greeting = nextGreeting;
          });
        }
      }, 60_000);
    });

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

  ngOnDestroy(): void {
    if (this.greetingTimer !== undefined) {
      clearInterval(this.greetingTimer);
      this.greetingTimer = undefined;
    }
  }

  computeGreeting(now: Date = new Date()): string {
    const hour = now.getHours();
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  ratioPercent(part: number, total: number): number {
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.max(8, Math.round((part / total) * 100)));
  }

  utilizationPercent(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  openSeatsPercent(batch: Batch): number {
    if (!batch.capacity || batch.capacity <= 0) return 0;
    return Math.min(100, Math.round((batch.remainingSeats / batch.capacity) * 100));
  }
}
