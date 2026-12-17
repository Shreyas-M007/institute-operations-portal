import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Trainer } from '../../../core/models/trainer.model';
import { TrainerService } from '../../../core/services/trainer.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getInitials } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-trainer-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DataTableComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './trainer-list.component.html',
  styleUrl: './trainer-list.component.css',
})
export class TrainerListComponent implements OnInit {
  private readonly trainerService = inject(TrainerService);

  readonly trainers = signal<Trainer[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly viewMode = signal<'table' | 'grid'>('table');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Trainer | null>(null);
  readonly deleting = signal(false);

  readonly stats = computed(() => {
    const list = this.trainers();
    return {
      total: list.length,
      active: list.filter((t) => t.active).length,
      batches: list.reduce((sum, t) => sum + t.batchCount, 0),
    };
  });

  initials(name: string): string {
    return getInitials(name);
  }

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
