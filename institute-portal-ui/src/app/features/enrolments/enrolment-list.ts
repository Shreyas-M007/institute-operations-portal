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
      <a routerLink="/enrolments/new" class="btn btn-brand">+ New Enrolment</a>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    <app-data-table
      [search]="search()"
      searchPlaceholder="Filter by student name, code, batch, or course..."
      [empty]="filteredEnrolments().length === 0"
      [loading]="loading()"
      emptyTitle="No enrolments found"
      emptyMessage="Enrol a student into an available batch or clear your filters."
      (searchChange)="search.set($event)"
    >
      <div table-filters class="d-flex flex-wrap gap-2">
        <label for="enrol-batch-filter" class="visually-hidden">Filter by batch</label>
        <select
          id="enrol-batch-filter"
          class="form-select form-select-sm"
          [ngModel]="batchFilter()"
          (ngModelChange)="onBatchFilterChange($event)"
        >
          <option value="">All Batches</option>
          @for (b of batches(); track b.batchId) {
            <option [value]="b.batchId">{{ b.batchCode }} ({{ b.enrolledCount }}/{{ b.capacity }})</option>
          }
        </select>

        <label for="enrol-status-filter" class="visually-hidden">Filter by status</label>
        <select
          id="enrol-status-filter"
          class="form-select form-select-sm"
          [ngModel]="statusFilter()"
          (ngModelChange)="onStatusFilterChange($event)"
        >
          <option value="">All Statuses</option>
          <option value="Enrolled">Enrolled</option>
          <option value="Waitlisted">Waitlisted</option>
          <option value="Completed">Completed</option>
          <option value="Withdrawn">Withdrawn</option>
        </select>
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
                  <a [routerLink]="['/students', row.studentId]" class="fw-semibold text-decoration-none text-dark">
                    {{ row.studentName }}
                  </a>
                  <div><span class="mono-code">{{ row.studentCode }}</span></div>
                </td>
                <td>
                  <a [routerLink]="['/batches', row.batchId, 'roster']" class="text-decoration-none">
                    <span class="mono-code">{{ row.batchCode }}</span>
                  </a>
                  <div class="small text-muted">{{ row.courseTitle }}</div>
                </td>
                <td class="small tabular-nums">{{ row.enrolmentDate }}</td>
                <td class="tabular-nums fw-semibold">{{ row.attendancePercentage | number: '1.2-2' }}%</td>
                <td><app-status-badge [status]="row.status" /></td>
                <td class="small text-muted">{{ row.remarks || '—' }}</td>
                <td class="text-end text-nowrap">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-primary me-1"
                    (click)="editingRow.set(row)"
                  >
                    Edit
                  </button>
                  @if (row.status !== 'Withdrawn') {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-warning me-1"
                      (click)="withdrawTarget.set(row)"
                    >
                      Withdraw
                    </button>
                  }
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    (click)="deleteTarget.set(row)"
                  >
                    Delete
                  </button>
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
