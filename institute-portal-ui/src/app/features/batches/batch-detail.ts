import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { BatchService } from '../../core/services/batch.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-batch-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadge, AlertBanner, ConfirmDialog, LoadingSpinner],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">{{ batch()?.batchCode ?? 'Batch Detail' }}</h1>
        <p class="page-subtitle">Schedule summary, trainer allocation, and capacity overview.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/batches" class="btn btn-outline-secondary">All Batches</a>
        @if (batch(); as b) {
          <a [routerLink]="['/batches', b.batchId, 'edit']" class="btn btn-outline-primary">Edit Batch</a>
          <a [routerLink]="['/batches', b.batchId, 'roster']" class="btn btn-brand">Open Batch Roster</a>
        }
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading batch details..." /></div>
    } @else if (batch(); as b) {
      <div class="surface-card">
        <div class="surface-card-header">
          <div class="d-flex align-items-center gap-2">
            <span class="mono-code">{{ b.batchCode }}</span>
            <app-status-badge [status]="b.status" />
            <app-status-badge [status]="b.mode" />
          </div>
          <div class="d-flex gap-2">
            @if (b.status !== 'Cancelled') {
              <button type="button" class="btn btn-sm btn-outline-warning" (click)="cancelBatch(b)">
                Cancel Batch
              </button>
            }
            <button type="button" class="btn btn-sm btn-outline-danger" (click)="confirmOpen.set(true)">
              Delete
            </button>
          </div>
        </div>
        <div class="surface-card-body">
          <div class="detail-grid mb-4">
            <div>
              <div class="detail-item-label">Course</div>
              <div class="detail-item-value">
                <a [routerLink]="['/courses', b.courseId]" class="text-decoration-none">
                  {{ b.courseCode }} — {{ b.courseTitle }}
                </a>
              </div>
            </div>
            <div>
              <div class="detail-item-label">Assigned Trainer</div>
              <div class="detail-item-value">
                <a [routerLink]="['/trainers', b.trainerId]" class="text-decoration-none">
                  {{ b.trainerName }} ({{ b.trainerCode }})
                </a>
              </div>
            </div>
            <div>
              <div class="detail-item-label">Schedule Window</div>
              <div class="detail-item-value tabular-nums">{{ b.startDate }} &rarr; {{ b.endDate }}</div>
            </div>
            <div>
              <div class="detail-item-label">Seat Allocation</div>
              <div class="detail-item-value tabular-nums">
                {{ b.enrolledCount }} enrolled / {{ b.capacity }} capacity ·
                <span [class]="b.remainingSeats === 0 ? 'text-danger fw-bold' : 'text-success fw-bold'">
                  {{ b.remainingSeats }} remaining
                </span>
                @if (b.waitlistedCount > 0) {
                  <span class="text-muted"> ({{ b.waitlistedCount }} waitlisted)</span>
                }
              </div>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 pt-3 border-top">
            <a [routerLink]="['/batches', b.batchId, 'roster']" class="btn btn-brand">
              View Roster &amp; Attendance
            </a>
            <a [routerLink]="['/enrolments/new']" [queryParams]="{ batchId: b.batchId }" class="btn btn-outline-primary">
              + Enrol Student in Batch
            </a>
          </div>
        </div>
      </div>

      <app-confirm-dialog
        [open]="confirmOpen()"
        title="Delete Batch"
        [message]="'Delete batch ' + b.batchCode + '? Batches with existing enrolments cannot be hard-deleted and should be Cancelled instead.'"
        confirmLabel="Delete Batch"
        [busy]="deleting()"
        (confirmed)="deleteBatch(b.batchId)"
        (cancelled)="confirmOpen.set(false)"
      />
    }
  `,
})
export class BatchDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly batchService = inject(BatchService);

  readonly batch = signal<Batch | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly deleting = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadBatch(id);
  }

  loadBatch(id: number): void {
    this.loading.set(true);
    this.batchService.getById(id).subscribe({
      next: (data) => {
        this.batch.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load batch.').message);
        this.loading.set(false);
      },
    });
  }

  cancelBatch(b: Batch): void {
    this.batchService
      .update(b.batchId, {
        batchCode: b.batchCode,
        courseId: b.courseId,
        trainerId: b.trainerId,
        startDate: b.startDate,
        endDate: b.endDate,
        mode: b.mode,
        capacity: b.capacity,
        status: 'Cancelled',
      })
      .subscribe({
        next: (updated) => {
          this.batch.set(updated);
          this.successMessage.set(`Batch ${updated.batchCode} has been cancelled.`);
        },
        error: (err) => this.errorMessage.set(parseApiError(err, 'Unable to cancel batch.').message),
      });
  }

  deleteBatch(id: number): void {
    this.deleting.set(true);
    this.batchService.delete(id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.router.navigate(['/batches']);
      },
      error: (err) => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.errorMessage.set(parseApiError(err, 'Cannot delete batch.').message);
      },
    });
  }
}
