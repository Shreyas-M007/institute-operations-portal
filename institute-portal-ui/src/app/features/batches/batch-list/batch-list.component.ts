import { Component, OnInit } from '@angular/core';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { BatchService } from '../../../core/services/batch.service';

@Component({
  selector: 'app-batch-list',
  standalone: false,
  templateUrl: './batch-list.component.html',
  styleUrls: ['./batch-list.component.css'],
})
export class BatchListComponent implements OnInit {
  batches: Batch[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  modeFilter = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;
  deleteTarget: Batch | null = null;
  deleting = false;

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Scheduled', value: 'Scheduled' },
    { label: 'Running', value: 'Running' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Cancelled', value: 'Cancelled' },
  ];

  constructor(private batchService: BatchService) {}

  get filteredBatches(): Batch[] {
    if (!this.modeFilter) return this.batches;
    return this.batches.filter((b) => b.mode === this.modeFilter);
  }

  ngOnInit(): void {
    this.loadBatches();
  }

  onSearchChange(val: string): void {
    this.search = val;
    this.loadBatches();
  }

  onStatusChange(val: string): void {
    this.statusFilter = val;
    this.loadBatches();
  }

  loadBatches(): void {
    this.loading = true;
    this.batchService.getAll({ search: this.search, status: this.statusFilter }).subscribe({
      next: (data) => {
        this.batches = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load batches.').message;
        this.loading = false;
      },
    });
  }

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  cancelBatch(batch: Batch): void {
    this.errorMessage = null;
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
          this.successMessage = `Batch ${updated.batchCode} marked as Cancelled.`;
          this.loadBatches();
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Unable to cancel batch.').message;
        },
      });
  }

  promptDelete(batch: Batch): void {
    this.errorMessage = null;
    this.deleteTarget = batch;
  }

  confirmDelete(): void {
    const target = this.deleteTarget;
    if (!target) return;
    this.deleting = true;
    this.batchService.delete(target.batchId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.successMessage = `Batch ${target.batchCode} deleted.`;
        this.loadBatches();
      },
      error: (err) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.errorMessage = parseApiError(err, 'Cannot delete batch.').message;
      },
    });
  }
}
