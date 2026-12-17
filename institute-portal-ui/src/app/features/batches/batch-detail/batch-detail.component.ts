import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { BatchService } from '../../../core/services/batch.service';

@Component({
  selector: 'app-batch-detail',
  standalone: false,
  templateUrl: './batch-detail.component.html',
  styleUrls: ['./batch-detail.component.css'],
})
export class BatchDetailComponent implements OnInit {
  batch: Batch | null = null;
  loading = true;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  confirmOpen = false;
  deleting = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private batchService: BatchService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadBatch(id);
  }

  loadBatch(id: number): void {
    this.loading = true;
    this.batchService.getById(id).subscribe({
      next: (data) => {
        this.batch = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load batch.').message;
        this.loading = false;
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
          this.batch = updated;
          this.successMessage = `Batch ${updated.batchCode} has been cancelled.`;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Unable to cancel batch.').message;
        },
      });
  }

  deleteBatch(id: number): void {
    this.deleting = true;
    this.batchService.delete(id).subscribe({
      next: () => {
        this.deleting = false;
        this.confirmOpen = false;
        this.router.navigate(['/batches']);
      },
      error: (err) => {
        this.deleting = false;
        this.confirmOpen = false;
        this.errorMessage = parseApiError(err, 'Cannot delete batch.').message;
      },
    });
  }
}
