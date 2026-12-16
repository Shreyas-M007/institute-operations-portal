import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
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
        <p class="page-subtitle">Schedule cohorts, allocate trainers, and track live seat capacity.</p>
      </div>
      <a routerLink="/batches/new" class="btn btn-brand">
        <i class="bi bi-calendar-plus" aria-hidden="true"></i> Schedule Batch
      </a>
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
      <div table-filters class="filter-tabs" role="tablist" aria-label="Filter batches by status">
        @for (opt of statusOptions; track opt.value) {
          <button
            type="button"
            class="filter-tab-btn"
            [class.active]="statusFilter() === opt.value"
            (click)="onStatusChange(opt.value)"
          >
            {{ opt.label }}
          </button>
        }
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
              <th>Seat Capacity</th>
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
                  <a [routerLink]="['/courses', batch.courseId]" class="row-title-link d-block">{{ batch.courseTitle }}</a>
                  <small class="text-muted">{{ batch.courseCode }}</small>
                </td>
                <td>{{ batch.trainerName }}</td>
                <td class="small tabular-nums text-nowrap text-muted">{{ batch.startDate }} &rarr; {{ batch.endDate }}</td>
                <td><app-status-badge [status]="batch.mode" /></td>
                <td style="min-width: 165px;">
                  <div class="d-flex justify-content-between small tabular-nums mb-1">
                    <span class="fw-semibold">{{ batch.enrolledCount }}/{{ batch.capacity }}</span>
                    <span [class]="batch.remainingSeats === 0 ? 'text-danger fw-semibold' : 'text-muted'">
                      {{ batch.remainingSeats === 0 ? 'Full' : batch.remainingSeats + ' left' }}
                    </span>
                  </div>
                  <div class="meter-track">
                    <div
                      class="meter-fill"
                      [class.full]="batch.remainingSeats === 0"
                      [style.width.%]="utilization(batch.enrolledCount, batch.capacity)"
                    ></div>
                  </div>
                </td>
                <td><app-status-badge [status]="batch.status" /></td>
                <td class="text-end text-nowrap">
                  <div class="row-action-group">
                    <a [routerLink]="['/batches', batch.batchId, 'roster']" class="btn btn-sm btn-soft">
                      <i class="bi bi-people" aria-hidden="true"></i> Roster
                    </a>
                    <a
                      [routerLink]="['/batches', batch.batchId, 'edit']"
                      class="icon-action-btn"
                      title="Edit batch"
                      aria-label="Edit batch"
                    >
                      <i class="bi bi-pencil" aria-hidden="true"></i>
                    </a>
                    @if (batch.status !== 'Cancelled') {
                      <button
                        type="button"
                        class="icon-action-btn warn"
                        title="Cancel batch"
                        aria-label="Cancel batch"
                        (click)="cancelBatch(batch)"
                      >
                        <i class="bi bi-slash-circle" aria-hidden="true"></i>
                      </button>
                    }
                    <button
                      type="button"
                      class="icon-action-btn danger"
                      title="Delete batch"
                      aria-label="Delete batch"
                      (click)="promptDelete(batch)"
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

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Scheduled', value: 'Scheduled' },
    { label: 'Running', value: 'Running' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Cancelled', value: 'Cancelled' },
  ];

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
    this.batchService.getAll({ search: this.search(), status: this.statusFilter() }).subscribe({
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

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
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
