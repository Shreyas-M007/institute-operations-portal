import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { BatchService } from '../../core/services/batch.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { DataTable } from '../../shared/components/data-table/data-table';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-batch-list',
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
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Training Batches</h1>
        <p class="page-subtitle">Schedule classroom cohorts, allocate trainers, and monitor seat availability.</p>
      </div>
      <a routerLink="/batches/new" class="btn btn-brand">+ Schedule Batch</a>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    <app-data-table
      [search]="search()"
      searchPlaceholder="Search by batch code, course, or trainer..."
      [empty]="batches().length === 0"
      [loading]="loading()"
      emptyTitle="No batches found"
      emptyMessage="Schedule a new training batch or clear your active filter."
      (searchChange)="onSearchChange($event)"
    >
      <div table-filters>
        <label for="batch-status-filter" class="visually-hidden">Filter by batch status</label>
        <select
          id="batch-status-filter"
          class="form-select form-select-sm"
          [ngModel]="statusFilter()"
          (ngModelChange)="onStatusChange($event)"
        >
          <option value="">All Statuses</option>
          <option value="Scheduled">Scheduled</option>
          <option value="Running">Running</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      <a empty-action routerLink="/batches/new" class="btn btn-sm btn-brand">Schedule Batch</a>

      @if (loading()) {
        <app-loading-spinner label="Loading batches..." />
      } @else {
        <table class="table portal-table">
          <thead>
            <tr>
              <th>Batch Code</th>
              <th>Course</th>
              <th>Trainer</th>
              <th>Dates</th>
              <th>Mode</th>
              <th>Seats (Enrolled / Cap)</th>
              <th>Status</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (batch of batches(); track batch.batchId) {
              <tr>
                <td>
                  <a [routerLink]="['/batches', batch.batchId]" class="text-decoration-none">
                    <span class="mono-code">{{ batch.batchCode }}</span>
                  </a>
                </td>
                <td>
                  <div class="fw-semibold">{{ batch.courseTitle }}</div>
                  <small class="text-muted">{{ batch.courseCode }}</small>
                </td>
                <td>{{ batch.trainerName }}</td>
                <td class="small tabular-nums text-nowrap">{{ batch.startDate }} &rarr; {{ batch.endDate }}</td>
                <td><app-status-badge [status]="batch.mode" /></td>
                <td class="tabular-nums">
                  <span class="fw-semibold">{{ batch.enrolledCount }}/{{ batch.capacity }}</span>
                  <span class="small ms-1" [class]="batch.remainingSeats === 0 ? 'text-danger fw-semibold' : 'text-muted'">
                    ({{ batch.remainingSeats }} left)
                  </span>
                </td>
                <td><app-status-badge [status]="batch.status" /></td>
                <td class="text-end text-nowrap">
                  <a [routerLink]="['/batches', batch.batchId, 'roster']" class="btn btn-sm btn-outline-primary me-1">Roster</a>
                  <a [routerLink]="['/batches', batch.batchId, 'edit']" class="btn btn-sm btn-outline-secondary me-1">Edit</a>
                  @if (batch.status !== 'Cancelled') {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-warning me-1"
                      (click)="cancelBatch(batch)"
                    >
                      Cancel
                    </button>
                  }
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    (click)="promptDelete(batch)"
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

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Batch"
      [message]="'Delete batch ' + (deleteTarget()?.batchCode ?? '') + '? Batches with existing enrolments cannot be hard-deleted and must be Cancelled instead.'"
      confirmLabel="Delete Batch"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `,
})
export class BatchList implements OnInit {
  private readonly batchService = inject(BatchService);

  readonly batches = signal<Batch[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Batch | null>(null);
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadBatches();
  }

  onSearchChange(val: string): void {
    this.search.set(val);
    this.loadBatches();
  }

  onStatusChange(val: string): void {
    this.statusFilter.set(val);
    this.loadBatches();
  }

  loadBatches(): void {
    this.loading.set(true);
    this.batchService
      .getAll({ search: this.search(), status: this.statusFilter() })
      .subscribe({
        next: (data) => {
          this.batches.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Failed to load batches.').message);
          this.loading.set(false);
        },
      });
  }

  cancelBatch(batch: Batch): void {
    this.errorMessage.set(null);
    this.batchService
      .update(batch.batchId, {
        batchCode: batch.batchCode,
        courseId: batch.courseId,
        trainerId: batch.trainerId,
        startDate: batch.startDate,
        endDate: batch.endDate,
        mode: batch.mode,
        capacity: batch.capacity,
        status: 'Cancelled',
      })
      .subscribe({
        next: (updated) => {
          this.successMessage.set(`Batch ${updated.batchCode} marked as Cancelled.`);
          this.loadBatches();
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Unable to cancel batch.').message);
        },
      });
  }

  promptDelete(batch: Batch): void {
    this.errorMessage.set(null);
    this.deleteTarget.set(batch);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.batchService.delete(target.batchId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`Batch ${target.batchCode} deleted.`);
        this.loadBatches();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Cannot delete batch.').message);
      },
    });
  }
}
