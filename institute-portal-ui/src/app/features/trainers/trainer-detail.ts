import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { Trainer } from '../../core/models/trainer.model';
import { BatchService } from '../../core/services/batch.service';
import { TrainerService } from '../../core/services/trainer.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-trainer-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadge, AlertBanner, ConfirmDialog, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/trainers">Trainers</a>
      <span aria-hidden="true">/</span>
      <span>{{ trainer()?.trainerCode ?? 'Profile' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ trainer()?.fullName ?? 'Trainer Profile' }}</h1>
        <p class="page-subtitle">Contact details, domain expertise, and assigned cohorts.</p>
      </div>
      <div class="d-flex gap-2">
        <a routerLink="/trainers" class="btn btn-soft">All Trainers</a>
        @if (trainer(); as t) {
          <a [routerLink]="['/trainers', t.trainerId, 'edit']" class="btn btn-brand">
            <i class="bi bi-pencil" aria-hidden="true"></i> Edit Trainer
          </a>
        }
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading trainer..." /></div>
    } @else if (trainer(); as t) {
      <div class="surface-card mb-4">
        <div class="surface-card-header">
          <div class="d-flex align-items-center gap-2">
            <span class="mono-code">{{ t.trainerCode }}</span>
            <app-status-badge [status]="t.active" />
          </div>
          <div class="row-action-group">
            <button type="button" class="btn btn-sm btn-soft" (click)="toggleActive(t)">
              <i [class]="t.active ? 'bi bi-pause-circle' : 'bi bi-play-circle'" aria-hidden="true"></i>
              {{ t.active ? 'Deactivate' : 'Activate' }}
            </button>
            <button
              type="button"
              class="icon-action-btn danger"
              title="Delete trainer"
              aria-label="Delete trainer"
              (click)="confirmOpen.set(true)"
            >
              <i class="bi bi-trash" aria-hidden="true"></i>
            </button>
          </div>
        </div>
        <div class="surface-card-body">
          <div class="detail-grid">
            <div>
              <div class="detail-item-label">Email</div>
              <div class="detail-item-value">{{ t.email }}</div>
            </div>
            <div>
              <div class="detail-item-label">Phone</div>
              <div class="detail-item-value tabular-nums">{{ t.phone }}</div>
            </div>
            <div>
              <div class="detail-item-label">Expertise</div>
              <div class="detail-item-value">{{ t.expertise }}</div>
            </div>
            <div>
              <div class="detail-item-label">Assigned Batches</div>
              <div class="detail-item-value tabular-nums">{{ batches().length }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <div class="surface-card-header">
          <h2 class="h6 fw-bold mb-0">Assigned Batches</h2>
        </div>
        @if (batches().length === 0) {
          <div class="p-4 text-center text-muted">No batches assigned to this trainer yet.</div>
        } @else {
          <div class="table-responsive">
            <table class="table portal-table">
              <thead>
                <tr>
                  <th>Batch Code</th>
                  <th>Course</th>
                  <th>Dates</th>
                  <th>Mode</th>
                  <th>Seats</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (b of batches(); track b.batchId) {
                  <tr>
                    <td><span class="mono-code">{{ b.batchCode }}</span></td>
                    <td class="fw-medium">{{ b.courseTitle }}</td>
                    <td class="small tabular-nums text-muted">{{ b.startDate }} &rarr; {{ b.endDate }}</td>
                    <td><app-status-badge [status]="b.mode" /></td>
                    <td class="tabular-nums fw-medium">{{ b.enrolledCount }}/{{ b.capacity }}</td>
                    <td><app-status-badge [status]="b.status" /></td>
                    <td class="text-end">
                      <div class="row-action-group">
                        <a [routerLink]="['/batches', b.batchId, 'roster']" class="btn btn-sm btn-soft">Roster</a>
                        <a [routerLink]="['/batches', b.batchId]" class="icon-action-btn" title="View batch" aria-label="View batch">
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

      <app-confirm-dialog
        [open]="confirmOpen()"
        title="Delete Trainer"
        [message]="'Delete ' + t.fullName + '? Trainers assigned to batches cannot be hard-deleted.'"
        confirmLabel="Delete"
        [busy]="deleting()"
        (confirmed)="deleteTrainer(t.trainerId)"
        (cancelled)="confirmOpen.set(false)"
      />
    }
  `,
})
export class TrainerDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly trainerService = inject(TrainerService);
  private readonly batchService = inject(BatchService);

  readonly trainer = signal<Trainer | null>(null);
  readonly batches = signal<Batch[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly deleting = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading.set(true);
    this.trainerService.getById(id).subscribe({
      next: (t) => {
        this.trainer.set(t);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load trainer.').message);
        this.loading.set(false);
      },
    });
    this.batchService.getAll({ trainerId: id }).subscribe({
      next: (list) => this.batches.set(list),
    });
  }

  toggleActive(t: Trainer): void {
    this.trainerService
      .update(t.trainerId, {
        trainerCode: t.trainerCode,
        fullName: t.fullName,
        email: t.email,
        phone: t.phone,
        expertise: t.expertise,
        active: !t.active,
      })
      .subscribe({
        next: (updated) => this.trainer.set(updated),
        error: (err) => this.errorMessage.set(parseApiError(err, 'Unable to update status.').message),
      });
  }

  deleteTrainer(id: number): void {
    this.deleting.set(true);
    this.trainerService.delete(id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.router.navigate(['/trainers']);
      },
      error: (err) => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.errorMessage.set(parseApiError(err, 'Cannot delete trainer.').message);
      },
    });
  }
}
