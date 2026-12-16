import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Trainer } from '../../core/models/trainer.model';
import { TrainerService } from '../../core/services/trainer.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { DataTable } from '../../shared/components/data-table/data-table';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-trainer-list',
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
        <h1 class="page-title">Trainer Directory</h1>
        <p class="page-subtitle">Manage faculty profiles, technical expertise, and batch allocations.</p>
      </div>
      <a routerLink="/trainers/new" class="btn btn-brand">
        <i class="bi bi-plus-lg" aria-hidden="true"></i> New Trainer
      </a>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    <app-data-table
      [search]="search()"
      searchPlaceholder="Search by name, code, email, or expertise..."
      [empty]="trainers().length === 0"
      [loading]="loading()"
      emptyTitle="No trainers found"
      emptyMessage="Register a trainer or adjust your search filter."
      (searchChange)="onSearchChange($event)"
    >
      <div table-filters class="filter-tabs" role="tablist" aria-label="Filter trainers by status">
        <button type="button" class="filter-tab-btn" [class.active]="activeFilter() === 'all'" (click)="onFilterChange('all')">All</button>
        <button type="button" class="filter-tab-btn" [class.active]="activeFilter() === 'true'" (click)="onFilterChange('true')">Active</button>
        <button type="button" class="filter-tab-btn" [class.active]="activeFilter() === 'false'" (click)="onFilterChange('false')">Inactive</button>
      </div>

      <a empty-action routerLink="/trainers/new" class="btn btn-sm btn-brand">Add Trainer</a>

      @if (loading()) {
        <app-loading-spinner label="Loading trainers..." />
      } @else {
        <table class="table portal-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name &amp; Contact</th>
              <th>Expertise</th>
              <th class="text-center">Batches</th>
              <th>Status</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (trainer of trainers(); track trainer.trainerId) {
              <tr>
                <td><span class="mono-code">{{ trainer.trainerCode }}</span></td>
                <td>
                  <a [routerLink]="['/trainers', trainer.trainerId]" class="row-title-link d-block">
                    {{ trainer.fullName }}
                  </a>
                  <small class="text-muted">{{ trainer.email }} · {{ trainer.phone }}</small>
                </td>
                <td>{{ trainer.expertise }}</td>
                <td class="text-center tabular-nums">{{ trainer.batchCount }}</td>
                <td><app-status-badge [status]="trainer.active" /></td>
                <td class="text-end text-nowrap">
                  <div class="row-action-group">
                    <a
                      [routerLink]="['/trainers', trainer.trainerId]"
                      class="icon-action-btn"
                      title="View profile"
                      aria-label="View trainer profile"
                    >
                      <i class="bi bi-eye" aria-hidden="true"></i>
                    </a>
                    <a
                      [routerLink]="['/trainers', trainer.trainerId, 'edit']"
                      class="icon-action-btn"
                      title="Edit trainer"
                      aria-label="Edit trainer"
                    >
                      <i class="bi bi-pencil" aria-hidden="true"></i>
                    </a>
                    <button
                      type="button"
                      class="icon-action-btn warn"
                      [title]="trainer.active ? 'Deactivate trainer' : 'Activate trainer'"
                      [attr.aria-label]="trainer.active ? 'Deactivate trainer' : 'Activate trainer'"
                      (click)="toggleActive(trainer)"
                    >
                      <i [class]="trainer.active ? 'bi bi-pause-circle' : 'bi bi-play-circle'" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      class="icon-action-btn danger"
                      title="Delete trainer"
                      aria-label="Delete trainer"
                      (click)="promptDelete(trainer)"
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
      title="Delete Trainer"
      [message]="'Delete trainer ' + (deleteTarget()?.fullName ?? '') + '? Trainers assigned to existing batches cannot be deleted and must be deactivated instead.'"
      confirmLabel="Delete Trainer"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `,
})
export class TrainerList implements OnInit {
  private readonly trainerService = inject(TrainerService);

  readonly trainers = signal<Trainer[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Trainer | null>(null);
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadTrainers();
  }

  onSearchChange(val: string): void {
    this.search.set(val);
    this.loadTrainers();
  }

  onFilterChange(val: 'all' | 'true' | 'false'): void {
    this.activeFilter.set(val);
    this.loadTrainers();
  }

  loadTrainers(): void {
    this.loading.set(true);
    const active = this.activeFilter() === 'all' ? null : this.activeFilter() === 'true';
    this.trainerService.getAll(this.search(), active).subscribe({
      next: (data) => {
        this.trainers.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load trainers.').message);
        this.loading.set(false);
      },
    });
  }

  toggleActive(trainer: Trainer): void {
    this.errorMessage.set(null);
    this.trainerService
      .update(trainer.trainerId, {
        trainerCode: trainer.trainerCode,
        fullName: trainer.fullName,
        email: trainer.email,
        phone: trainer.phone,
        expertise: trainer.expertise,
        active: !trainer.active,
      })
      .subscribe({
        next: (updated) => {
          this.successMessage.set(
            `Trainer ${updated.trainerCode} marked as ${updated.active ? 'Active' : 'Inactive'}.`
          );
          this.loadTrainers();
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Unable to update trainer status.').message);
        },
      });
  }

  promptDelete(trainer: Trainer): void {
    this.errorMessage.set(null);
    this.deleteTarget.set(trainer);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.trainerService.delete(target.trainerId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`Trainer ${target.trainerCode} deleted.`);
        this.loadTrainers();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Cannot delete trainer.').message);
      },
    });
  }
}
