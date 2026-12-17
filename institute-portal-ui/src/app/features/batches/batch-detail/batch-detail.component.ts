import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { BatchService } from '../../../core/services/batch.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-batch-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './batch-detail.component.html',
  styleUrl: './batch-detail.component.css',
})
export class BatchDetailComponent implements OnInit {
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

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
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
