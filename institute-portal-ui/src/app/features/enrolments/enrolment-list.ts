import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { Enrolment } from '../../core/models/enrolment.model';
import { BatchService } from '../../core/services/batch.service';
import { EnrolmentService } from '../../core/services/enrolment.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { DataTable } from '../../shared/components/data-table/data-table';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { AttendanceEditor } from './attendance-editor';

@Component({
  selector: 'app-enrolment-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DataTable,
    StatusBadge,
    AlertBanner,
    ConfirmDialog,
    LoadingSpinner,
    AttendanceEditor,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Student Enrolments</h1>
        <p class="page-subtitle">Track active enrolments, waitlists, attendance records, and withdrawals.</p>
      </div>
      <a routerLink="/enrolments/new" class="btn btn-brand">
        <i class="bi bi-person-plus" aria-hidden="true"></i> New Enrolment
      </a>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    <app-data-table
      [search]="search()"
      [debounceMs]="0"
      searchPlaceholder="Filter by student name, code, batch, or course..."
      [empty]="filteredEnrolments().length === 0"
      [loading]="loading()"
      emptyTitle="No enrolments found"
      emptyMessage="Enrol a student into an available batch or clear your filters."
      (searchChange)="search.set($event)"
    >
      <div table-filters class="d-flex flex-wrap align-items-center gap-2">
        <label for="enrol-batch-filter" class="visually-hidden">Filter by batch</label>
        <select
          id="enrol-batch-filter"
          class="form-select form-select-sm"
          style="max-width: 240px;"
          [ngModel]="batchFilter()"
          (ngModelChange)="onBatchFilterChange($event)"
        >
          <option value="">All Batches</option>
          @for (b of batches(); track b.batchId) {
            <option [value]="b.batchId">{{ b.batchCode }} ({{ b.enrolledCount }}/{{ b.capacity }})</option>
          }
        </select>

        <div class="filter-tabs" role="tablist" aria-label="Filter enrolments by status">
          @for (opt of statusOptions; track opt.value) {
            <button
              type="button"
              class="filter-tab-btn"
              [class.active]="statusFilter() === opt.value"
              (click)="onStatusFilterChange(opt.value)"
            >
              {{ opt.label }}
            </button>
          }
        </div>
      </div>

      <a empty-action routerLink="/enrolments/new" class="btn btn-sm btn-brand">Enrol Student</a>

      @if (loading()) {
        <app-loading-spinner label="Loading enrolments..." />
      } @else {
        <table class="table portal-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Batch &amp; Course</th>
              <th>Enrolment Date</th>
              <th>Attendance</th>
              <th>Status</th>
              <th>Remarks</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (row of filteredEnrolments(); track row.enrolmentId) {
              <tr>
                <td>
                  <a [routerLink]="['/students', row.studentId]" class="row-title-link d-block">
                    {{ row.studentName }}
                  </a>
                  <span class="mono-code">{{ row.studentCode }}</span>
                </td>
                <td>
                  <a [routerLink]="['/batches', row.batchId, 'roster']" class="text-decoration-none">
                    <span class="mono-code">{{ row.batchCode }}</span>
                  </a>
                  <div class="small text-muted mt-1">{{ row.courseTitle }}</div>
                </td>
                <td class="small tabular-nums text-muted">{{ row.enrolmentDate }}</td>
                <td style="min-width: 140px;">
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
                      <i class="bi bi-sliders2" aria-hidden="true"></i> Update
                    </button>
                    @if (row.status !== 'Withdrawn') {
                      <button
                        type="button"
                        class="icon-action-btn warn"
                        title="Withdraw enrolment"
                        aria-label="Withdraw enrolment"
                        (click)="withdrawTarget.set(row)"
                      >
                        <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
                      </button>
                    }
                    <button
                      type="button"
                      class="icon-action-btn danger"
                      title="Delete record"
                      aria-label="Delete enrolment record"
                      (click)="deleteTarget.set(row)"
                    >
                      <i class="bi bi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </app-data-table>

    <app-attendance-editor
      [enrolment]="editingRow()"
      (saved)="onEdited($event)"
      (closed)="editingRow.set(null)"
    />

    <app-confirm-dialog
      [open]="!!withdrawTarget()"
      title="Withdraw Enrolment"
      [message]="'Withdraw ' + (withdrawTarget()?.studentName ?? '') + ' from ' + (withdrawTarget()?.batchCode ?? '') + '? This releases one seat in the batch.'"
      confirmLabel="Withdraw"
      [busy]="busy()"
      (confirmed)="confirmWithdraw()"
      (cancelled)="withdrawTarget.set(null)"
    />

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Enrolment Record"
      [message]="'Permanently remove enrolment record #' + (deleteTarget()?.enrolmentId ?? '') + ' for ' + (deleteTarget()?.studentName ?? '') + '?'"
      confirmLabel="Delete Record"
      [busy]="busy()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `,
})
export class EnrolmentList implements OnInit {
  private readonly enrolmentService = inject(EnrolmentService);
  private readonly batchService = inject(BatchService);

  readonly enrolments = signal<Enrolment[]>([]);
  readonly batches = signal<Batch[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly batchFilter = signal('');
  readonly statusFilter = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly editingRow = signal<Enrolment | null>(null);
  readonly withdrawTarget = signal<Enrolment | null>(null);
  readonly deleteTarget = signal<Enrolment | null>(null);
  readonly busy = signal(false);

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Enrolled', value: 'Enrolled' },
    { label: 'Waitlisted', value: 'Waitlisted' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Withdrawn', value: 'Withdrawn' },
  ];

  readonly filteredEnrolments = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.enrolments();
    return this.enrolments().filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.studentCode.toLowerCase().includes(q) ||
        e.batchCode.toLowerCase().includes(q) ||
        e.courseTitle.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadAll();
  }

  onBatchFilterChange(val: string): void {
    this.batchFilter.set(val);
    this.loadEnrolments();
  }

  onStatusFilterChange(val: string): void {
    this.statusFilter.set(val);
    this.loadEnrolments();
  }

  loadAll(): void {
    this.loading.set(true);
    forkJoin({
      batches: this.batchService.getAll(),
      enrolments: this.enrolmentService.getAll({
        batchId: this.batchFilter() ? Number(this.batchFilter()) : undefined,
        status: this.statusFilter() || undefined,
      }),
    }).subscribe({
      next: ({ batches, enrolments }) => {
        this.batches.set(batches);
        this.enrolments.set(enrolments);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load enrolments.').message);
        this.loading.set(false);
      },
    });
  }

  loadEnrolments(): void {
    this.loading.set(true);
    this.enrolmentService
      .getAll({
        batchId: this.batchFilter() ? Number(this.batchFilter()) : undefined,
        status: this.statusFilter() || undefined,
      })
      .subscribe({
        next: (data) => {
          this.enrolments.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Failed to filter enrolments.').message);
          this.loading.set(false);
        },
      });
  }

  onEdited(updated: Enrolment): void {
    this.editingRow.set(null);
    this.successMessage.set(`Updated enrolment for ${updated.studentName} (${updated.status}).`);
    this.loadAll();
  }

  confirmWithdraw(): void {
    const target = this.withdrawTarget();
    if (!target) return;
    this.busy.set(true);
    this.enrolmentService.withdraw(target).subscribe({
      next: () => {
        this.busy.set(false);
        this.withdrawTarget.set(null);
        this.successMessage.set(`Withdrew ${target.studentName} from ${target.batchCode}.`);
        this.loadAll();
      },
      error: (err) => {
        this.busy.set(false);
        this.withdrawTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Unable to withdraw enrolment.').message);
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.busy.set(true);
    this.enrolmentService.delete(target.enrolmentId).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`Enrolment record removed.`);
        this.loadAll();
      },
      error: (err) => {
        this.busy.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Unable to delete enrolment.').message);
      },
    });
  }
}
