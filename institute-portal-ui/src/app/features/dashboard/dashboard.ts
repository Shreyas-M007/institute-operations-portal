import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { DashboardSummary } from '../../core/models/dashboard.model';
import { DashboardService } from '../../core/services/dashboard.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadge, AlertBanner, LoadingSpinner],
  template: `
    <div class="page-header dashboard-hero">
      <div>
        <span class="dashboard-eyebrow"><i class="bi bi-activity" aria-hidden="true"></i> OVERVIEW &amp; PERFORMANCE</span>
        <h1 class="page-title">Institute Operations</h1>
        <p class="page-subtitle">Real-time cohort capacity, trainer allocation, and student enrolment metrics.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/batches/new" class="btn btn-soft">
          <i class="bi bi-calendar-plus" aria-hidden="true"></i> Schedule Batch
        </a>
        <a routerLink="/enrolments/new" class="btn btn-brand">
          <i class="bi bi-person-plus" aria-hidden="true"></i> Enrol Student
        </a>
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card">
        <app-loading-spinner label="Loading dashboard metrics..." />
      </div>
    } @else if (summary(); as data) {
      <div class="row g-3 mb-4">
        <div class="col-12 col-lg-5">
          <div class="pulse-card">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="pulse-label">Active Seat Occupancy</div>
                <div class="pulse-figure tabular-nums">
                  {{ seatTotals().occupied }}<span class="pulse-total"> / {{ seatTotals().capacity }}</span>
                </div>
              </div>
              <span class="pulse-pct tabular-nums">{{ seatTotals().rate }}%</span>
            </div>

            <div class="pulse-bar-track my-3">
              <div class="pulse-bar-fill" [style.width.%]="seatTotals().rate"></div>
            </div>

            <div class="pulse-meta-row">
              <div>
                <span class="pulse-meta-val tabular-nums">{{ seatTotals().remaining }}</span>
                <span class="pulse-meta-key">Open Seats</span>
              </div>
              <div>
                <span class="pulse-meta-val tabular-nums">{{ seatTotals().fullCount }}</span>
                <span class="pulse-meta-key">Full Batches</span>
              </div>
              <div>
                <span class="pulse-meta-val tabular-nums">{{ data.activeTrainers }}</span>
                <span class="pulse-meta-key">Active Trainers</span>
              </div>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-7">
          <div class="row g-3 h-100">
            <div class="col-6">
              <a routerLink="/courses" class="kpi-tile text-decoration-none">
                <div class="kpi-top">
                  <span class="kpi-label">Active Courses</span>
                  <span class="kpi-icon accent"><i class="bi bi-journal-code" aria-hidden="true"></i></span>
                </div>
                <div class="kpi-value tabular-nums">{{ data.activeCourses }}</div>
                <div class="kpi-meta">{{ data.totalCourses }} total in catalogue</div>
              </a>
            </div>
            <div class="col-6">
              <a routerLink="/batches" class="kpi-tile text-decoration-none">
                <div class="kpi-top">
                  <span class="kpi-label">Running Batches</span>
                  <span class="kpi-icon accent"><i class="bi bi-calendar3" aria-hidden="true"></i></span>
                </div>
                <div class="kpi-value tabular-nums">{{ data.runningBatches }}</div>
                <div class="kpi-meta">{{ data.scheduledBatches }} scheduled upcoming</div>
              </a>
            </div>
            <div class="col-6">
              <a routerLink="/enrolments" class="kpi-tile text-decoration-none">
                <div class="kpi-top">
                  <span class="kpi-label">Active Enrolments</span>
                  <span class="kpi-icon"><i class="bi bi-person-check" aria-hidden="true"></i></span>
                </div>
                <div class="kpi-value tabular-nums">{{ data.activeEnrolments }}</div>
                <div class="kpi-meta">{{ data.waitlistedEnrolments }} waitlisted · {{ data.totalEnrolments }} total</div>
              </a>
            </div>
            <div class="col-6">
              <a routerLink="/students" class="kpi-tile text-decoration-none">
                <div class="kpi-top">
                  <span class="kpi-label">Total Students</span>
                  <span class="kpi-icon"><i class="bi bi-mortarboard" aria-hidden="true"></i></span>
                </div>
                <div class="kpi-value tabular-nums">{{ data.totalStudents }}</div>
                <div class="kpi-meta">{{ data.activeStudents }} active student records</div>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <div class="surface-card-header">
          <div>
            <h2 class="h6 fw-bold mb-0">Batch Capacity &amp; Status Overview</h2>
            <small class="text-muted">Live seat allocation across training cohorts.</small>
          </div>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <div class="filter-tabs" role="tablist" aria-label="Filter batches by status">
              @for (tab of statusTabs; track tab) {
                <button
                  type="button"
                  class="filter-tab-btn"
                  [class.active]="selectedTab() === tab"
                  (click)="selectedTab.set(tab)"
                >
                  {{ tab }}
                </button>
              }
            </div>
            <a routerLink="/batches" class="btn btn-sm btn-soft">All Batches</a>
          </div>
        </div>

        @if (filteredBatches().length === 0) {
          <div class="p-5 text-center text-muted">
            No batches match the "{{ selectedTab() }}" filter.
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table portal-table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Course</th>
                  <th>Trainer</th>
                  <th>Schedule</th>
                  <th>Mode</th>
                  <th>Seat Utilization</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (b of filteredBatches(); track b.batchId) {
                  <tr>
                    <td>
                      <a [routerLink]="['/batches', b.batchId]" class="text-decoration-none">
                        <span class="mono-code">{{ b.batchCode }}</span>
                      </a>
                    </td>
                    <td>
                      <a [routerLink]="['/courses', b.courseId]" class="row-title-link d-block">{{ b.courseTitle }}</a>
                      <small class="text-muted">{{ b.courseCode }}</small>
                    </td>
                    <td>{{ b.trainerName }}</td>
                    <td class="tabular-nums small text-nowrap text-muted">
                      {{ b.startDate }} &rarr; {{ b.endDate }}
                    </td>
                    <td>
                      <app-status-badge [status]="b.mode" />
                    </td>
                    <td style="min-width: 185px;">
                      <div class="d-flex justify-content-between small tabular-nums mb-1">
                        <span class="fw-semibold">{{ b.enrolledCount }}/{{ b.capacity }}</span>
                        <span [class]="b.remainingSeats === 0 ? 'text-danger fw-semibold' : 'text-muted'">
                          {{ b.remainingSeats === 0 ? 'Full' : b.remainingSeats + ' left' }}
                        </span>
                      </div>
                      <div class="meter-track">
                        <div
                          class="meter-fill"
                          [class.full]="b.remainingSeats === 0"
                          [class.warn]="b.remainingSeats > 0 && utilizationPercent(b.enrolledCount, b.capacity) >= 80"
                          [style.width.%]="utilizationPercent(b.enrolledCount, b.capacity)"
                        ></div>
                      </div>
                    </td>
                    <td>
                      <app-status-badge [status]="b.status" />
                    </td>
                    <td class="text-end text-nowrap">
                      <div class="row-action-group">
                        <a [routerLink]="['/batches', b.batchId, 'roster']" class="btn btn-sm btn-soft">
                          <i class="bi bi-people" aria-hidden="true"></i> Roster
                        </a>
                        <a
                          [routerLink]="['/batches', b.batchId]"
                          class="icon-action-btn"
                          title="Batch details"
                          aria-label="View batch details"
                        >
                          <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      .pulse-card {
        background: var(--ink-primary);
        color: #ffffff;
        border-radius: var(--radius-lg);
        padding: 1.4rem 1.5rem;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        box-shadow: var(--shadow-hover);
      }
      .pulse-label {
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #a1a8b0;
        font-weight: 700;
        margin-bottom: 0.35rem;
      }
      .pulse-figure {
        font-size: clamp(2rem, 3vw, 2.55rem);
        font-weight: 800;
        letter-spacing: -0.03em;
        line-height: 1.05;
      }
      .pulse-total {
        font-size: 1.15rem;
        font-weight: 500;
        color: #9ca3af;
      }
      .pulse-pct {
        background: rgba(20, 184, 166, 0.16);
        color: #5eead4;
        border: 1px solid rgba(94, 234, 212, 0.28);
        padding: 0.25rem 0.65rem;
        border-radius: 999px;
        font-size: 0.82rem;
        font-weight: 700;
      }
      .pulse-bar-track {
        height: 8px;
        background: rgba(255, 255, 255, 0.12);
        border-radius: 999px;
        overflow: hidden;
      }
      .pulse-bar-fill {
        height: 100%;
        background: #2dd4bf;
        border-radius: 999px;
        transition: width 0.3s ease;
      }
      .pulse-meta-row {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 0.75rem;
        padding-top: 0.9rem;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }
      .pulse-meta-val {
        display: block;
        font-size: 1.1rem;
        font-weight: 700;
        color: #ffffff;
      }
      .pulse-meta-key {
        font-size: 0.74rem;
        color: #9ca3af;
      }
    `,
  ],
})
export class Dashboard implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly selectedTab = signal<string>('All');
  readonly statusTabs = ['All', 'Running', 'Scheduled', 'Completed'];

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
