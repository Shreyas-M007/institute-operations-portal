import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Trainer } from '../../../core/models/trainer.model';
import { BatchService } from '../../../core/services/batch.service';
import { TrainerService } from '../../../core/services/trainer.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getInitials } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-trainer-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './trainer-detail.component.html',
  styleUrl: './trainer-detail.component.css',
})
export class TrainerDetailComponent implements OnInit {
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

  initials(name: string): string {
    return getInitials(name);
  }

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
