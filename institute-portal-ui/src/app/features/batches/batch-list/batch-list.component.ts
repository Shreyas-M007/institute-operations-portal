import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { BatchService } from '../../../core/services/batch.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-batch-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DataTableComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './batch-list.component.html',
  styleUrl: './batch-list.component.css',
})
export class BatchListComponent implements OnInit {
  private readonly batchService = inject(BatchService);

  readonly batches = signal<Batch[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly modeFilter = signal('');
  readonly viewMode = signal<'table' | 'grid'>('table');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Batch | null>(null);
  readonly deleting = signal(false);

  readonly filteredBatches = computed(() => {
    const mode = this.modeFilter();
    const list = this.batches();
    if (!mode) return list;
    return list.filter((b) => b.mode === mode);
  });

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Scheduled', value: 'Scheduled' },
    { label: 'Running', value: 'Running' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Cancelled', value: 'Cancelled' },
  ];

  readonly stats = computed(() => {
    const list = this.filteredBatches();
    return {
      total: list.length,
      running: list.filter((b) => b.status === 'Running').length,
      openSeats: list
        .filter((b) => b.status === 'Running' || b.status === 'Scheduled')
        .reduce((sum, b) => sum + b.remainingSeats, 0),
    };
  });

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
