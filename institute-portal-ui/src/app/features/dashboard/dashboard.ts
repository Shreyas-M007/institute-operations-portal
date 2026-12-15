import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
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
    <div class="page-header">
      <div>
        <h1 class="page-title">Institute Operations Dashboard</h1>
        <p class="page-subtitle">Live overview of active courses, running cohorts, seat utilization, and enrolments.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/batches/new" class="btn btn-outline-secondary">+ Schedule Batch</a>
        <a routerLink="/enrolments/new" class="btn btn-brand">+ Enrol Student</a>
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card">
        <app-loading-spinner label="Loading dashboard metrics..." />
      </div>
    } @else if (summary(); as data) {
      <div class="row g-3 mb-4">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card">
            <span class="kpi-label">Active Courses</span>
            <span class="kpi-value tabular-nums">{{ data.activeCourses }}</span>
            <span class="kpi-meta">{{ data.totalCourses }} total in catalogue · {{ data.activeTrainers }} active trainers</span>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card">
            <span class="kpi-label">Running Batches</span>
            <span class="kpi-value tabular-nums">{{ data.runningBatches }}</span>
            <span class="kpi-meta">{{ data.scheduledBatches }} scheduled upcoming</span>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card">
            <span class="kpi-label">Active Enrolments</span>
            <span class="kpi-value tabular-nums">{{ data.activeEnrolments }}</span>
            <span class="kpi-meta">{{ data.waitlistedEnrolments }} waitlisted · {{ data.totalEnrolments }} total records</span>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="kpi-card">
            <span class="kpi-label">Total Students</span>
            <span class="kpi-value tabular-nums">{{ data.totalStudents }}</span>
            <span class="kpi-meta">{{ data.activeStudents }} active student records</span>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <div class="surface-card-header">
          <div>
            <h2 class="h6 fw-bold mb-0">Batch Capacity &amp; Enrolment Summary</h2>
            <small class="text-muted">Monitor live seat occupancy across scheduled and running training batches.</small>
          </div>
          <a routerLink="/batches" class="btn btn-sm btn-outline-secondary">All Batches</a>
        </div>

        @if (data.batches.length === 0) {
          <div class="p-4 text-center text-muted">
            No training batches scheduled yet. <a routerLink="/batches/new">Schedule the first batch</a>.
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
                @for (b of data.batches; track b.batchId) {
                  <tr>
                    <td>
                      <a [routerLink]="['/batches', b.batchId]" class="text-decoration-none">
                        <span class="mono-code">{{ b.batchCode }}</span>
                      </a>
                    </td>
                    <td>
                      <div class="fw-semibold">{{ b.courseTitle }}</div>
                      <small class="text-muted">{{ b.courseCode }}</small>
                    </td>
                    <td>{{ b.trainerName }}</td>
                    <td class="tabular-nums small text-nowrap">
                      {{ b.startDate }} &rarr; {{ b.endDate }}
                    </td>
                    <td>
                      <app-status-badge [status]="b.mode" />
                    </td>
                    <td style="min-width: 175px;">
                      <div class="d-flex justify-content-between small tabular-nums mb-1">
                        <span class="fw-semibold">{{ b.enrolledCount }}/{{ b.capacity }}</span>
                        <span [class]="b.remainingSeats === 0 ? 'text-danger fw-semibold' : 'text-muted'">
                          {{ b.remainingSeats }} left
                        </span>
                      </div>
                      <div class="progress" style="height: 6px;">
                        <div
                          class="progress-bar"
                          [class]="b.remainingSeats === 0 ? 'bg-danger' : 'bg-success'"
                          [style.width.%]="utilizationPercent(b.enrolledCount, b.capacity)"
                          role="progressbar"
                          [attr.aria-valuenow]="b.enrolledCount"
                          [attr.aria-valuemin]="0"
                          [attr.aria-valuemax]="b.capacity"
                        ></div>
                      </div>
                    </td>
                    <td>
                      <app-status-badge [status]="b.status" />
                    </td>
                    <td class="text-end text-nowrap">
                      <a [routerLink]="['/batches', b.batchId, 'roster']" class="btn btn-sm btn-outline-primary me-1">
                        Roster
                      </a>
                      <a [routerLink]="['/batches', b.batchId]" class="btn btn-sm btn-outline-secondary">
                        View
                      </a>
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
})
export class Dashboard implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadSummary();
  }

  loadSummary(): void {
    this.loading.set(true);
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
