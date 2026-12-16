import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { Enrolment } from '../../core/models/enrolment.model';
import { BatchService } from '../../core/services/batch.service';
import { EnrolmentService } from '../../core/services/enrolment.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { AttendanceEditor } from '../enrolments/attendance-editor';

@Component({
  selector: 'app-batch-roster',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadge,
    AlertBanner,
    ConfirmDialog,
    LoadingSpinner,
    AttendanceEditor,
  ],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/batches">Batches</a>
      <span aria-hidden="true">/</span>
      @if (batch(); as b) {
        <a [routerLink]="['/batches', b.batchId]">{{ b.batchCode }}</a>
        <span aria-hidden="true">/</span>
      }
      <span>Roster</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">Batch Roster &amp; Attendance</h1>
        <p class="page-subtitle">Manage enrolled learners, seat capacity, attendance percentages, and withdrawals.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        @if (batch(); as b) {
          <a [routerLink]="['/batches', b.batchId]" class="btn btn-soft">Batch Details</a>
          <a [routerLink]="['/enrolments/new']" [queryParams]="{ batchId: b.batchId }" class="btn btn-brand">
            <i class="bi bi-person-plus" aria-hidden="true"></i> Enrol Student
          </a>
        }
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading batch roster..." /></div>
    } @else if (batch(); as b) {
      <div class="surface-card mb-4">
        <div class="surface-card-body">
          <div class="detail-grid align-items-center">
            <div>
              <div class="detail-item-label">Batch</div>
              <div class="detail-item-value d-flex align-items-center gap-2">
                <span class="mono-code">{{ b.batchCode }}</span>
                <app-status-badge [status]="b.status" />
              </div>
            </div>
            <div>
              <div class="detail-item-label">Course &amp; Trainer</div>
              <div class="detail-item-value">{{ b.courseTitle }} · {{ b.trainerName }}</div>
            </div>
            <div>
              <div class="detail-item-label">Seat Occupancy</div>
              <div class="detail-item-value tabular-nums mb-1">
                <strong>{{ b.enrolledCount }}</strong> / {{ b.capacity }} enrolled
                @if (b.waitlistedCount > 0) {
                  <span class="text-muted small">({{ b.waitlistedCount }} waitlisted)</span>
                }
              </div>
              <div class="meter-track">
                <div
                  class="meter-fill"
                  [class.full]="b.remainingSeats === 0"
                  [style.width.%]="utilization(b.enrolledCount, b.capacity)"
                ></div>
              </div>
            </div>
            <div>
              <div class="detail-item-label">Remaining Seats</div>
              <div
                class="detail-item-value tabular-nums fw-bold"
                [class]="b.remainingSeats === 0 ? 'text-danger' : 'text-success'"
              >
                {{ b.remainingSeats }} seat(s) available
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <div class="surface-card-header">
          <h2 class="h6 fw-bold mb-0">Enrolment Roster ({{ roster().length }} records)</h2>
        </div>
        @if (roster().length === 0) {
          <div class="p-5 text-center text-muted">
            No students enrolled in this batch yet.
            <a [routerLink]="['/enrolments/new']" [queryParams]="{ batchId: b.batchId }">Enrol a student</a>.
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table portal-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Enrolment Date</th>
                  <th>Attendance</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (row of roster(); track row.enrolmentId) {
                  <tr>
                    <td>
                      <a [routerLink]="['/students', row.studentId]" class="row-title-link d-block">
                        {{ row.studentName }}
                      </a>
                      <span class="mono-code">{{ row.studentCode }}</span>
                    </td>
                    <td class="small text-muted">{{ row.studentEmail }}</td>
                    <td class="small tabular-nums text-muted">{{ row.enrolmentDate }}</td>
                    <td style="min-width: 145px;">
                      <div class="tabular-nums fw-semibold small mb-1">{{ row.attendancePercentage | number: '1.2-2' }}%</div>
                      <div class="meter-track">
                        <div
                          class="meter-fill"
                          [class.warn]="row.attendancePercentage < 75 && row.attendancePercentage >= 50"
                          [class.full]="row.attendancePercentage < 50"
                          [style.width.%]="row.attendancePercentage"
                        ></div>
                      </div>
                    </td>
                    <td><app-status-badge [status]="row.status" /></td>
                    <td class="small text-muted">{{ row.remarks || '—' }}</td>
                    <td class="text-end text-nowrap">
                      <div class="row-action-group">
                        <button
                          type="button"
                          class="btn btn-sm btn-soft"
                          (click)="editingRow.set(row)"
                        >
                          <i class="bi bi-sliders2" aria-hidden="true"></i> Attendance
                        </button>
                        @if (row.status !== 'Withdrawn') {
                          <button
                            type="button"
                            class="icon-action-btn danger"
                            title="Withdraw student"
                            aria-label="Withdraw student"
                            (click)="withdrawTarget.set(row)"
                          >
                            <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
                          </button>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <app-attendance-editor
        [enrolment]="editingRow()"
        (saved)="onSaved($event)"
        (closed)="editingRow.set(null)"
      />

      <app-confirm-dialog
        [open]="!!withdrawTarget()"
        title="Withdraw Student"
        [message]="'Withdraw ' + (withdrawTarget()?.studentName ?? '') + ' from ' + b.batchCode + '? This immediately frees up a seat in batch capacity.'"
        confirmLabel="Withdraw Enrolment"
        [busy]="withdrawing()"
        (confirmed)="confirmWithdraw()"
        (cancelled)="withdrawTarget.set(null)"
      />
    }
  `,
})
export class BatchRoster implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly batchService = inject(BatchService);
  private readonly enrolmentService = inject(EnrolmentService);

  private batchId = 0;
  readonly batch = signal<Batch | null>(null);
  readonly roster = signal<Enrolment[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly editingRow = signal<Enrolment | null>(null);
  readonly withdrawTarget = signal<Enrolment | null>(null);
  readonly withdrawing = signal(false);

  ngOnInit(): void {
    this.batchId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadRoster();
  }

  loadRoster(): void {
    this.loading.set(true);
    forkJoin({
      batch: this.batchService.getById(this.batchId),
      roster: this.enrolmentService.getBatchRoster(this.batchId),
    }).subscribe({
      next: ({ batch, roster }) => {
        this.batch.set(batch);
        this.roster.set(roster);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load batch roster.').message);
        this.loading.set(false);
      },
    });
  }

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  onSaved(updated: Enrolment): void {
    this.editingRow.set(null);
    this.successMessage.set(`Updated ${updated.studentName} (${updated.status}, ${updated.attendancePercentage}% attendance).`);
    this.loadRoster();
  }

  confirmWithdraw(): void {
    const target = this.withdrawTarget();
    if (!target) return;
    this.withdrawing.set(true);
    this.enrolmentService.withdraw(target).subscribe({
      next: () => {
        this.withdrawing.set(false);
        this.withdrawTarget.set(null);
        this.successMessage.set(`${target.studentName} withdrawn. Active seat released.`);
        this.loadRoster();
      },
      error: (err) => {
        this.withdrawing.set(false);
        this.withdrawTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Failed to withdraw student.').message);
      },
    });
  }
}
