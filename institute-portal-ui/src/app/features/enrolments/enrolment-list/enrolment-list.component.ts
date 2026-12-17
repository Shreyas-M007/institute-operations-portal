import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Enrolment } from '../../../core/models/enrolment.model';
import { BatchService } from '../../../core/services/batch.service';
import { EnrolmentService } from '../../../core/services/enrolment.service';

@Component({
  selector: 'app-enrolment-list',
  standalone: false,
  templateUrl: './enrolment-list.component.html',
  styleUrls: ['./enrolment-list.component.css'],
})
export class EnrolmentListComponent implements OnInit {
  enrolments: Enrolment[] = [];
  batches: Batch[] = [];
  loading = true;
  search = '';
  batchFilter = '';
  statusFilter = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;

  editingRow: Enrolment | null = null;
  withdrawTarget: Enrolment | null = null;
  deleteTarget: Enrolment | null = null;
  busy = false;

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Enrolled', value: 'Enrolled' },
    { label: 'Waitlisted', value: 'Waitlisted' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Withdrawn', value: 'Withdrawn' },
  ];

  constructor(
    private enrolmentService: EnrolmentService,
    private batchService: BatchService
  ) {}

  get filteredEnrolments(): Enrolment[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.enrolments;
    return this.enrolments.filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.studentCode.toLowerCase().includes(q) ||
        e.batchCode.toLowerCase().includes(q) ||
        e.courseTitle.toLowerCase().includes(q)
    );
  }

  ngOnInit(): void {
    this.loadAll();
  }

  onBatchFilterChange(val: string): void {
    this.batchFilter = val;
    this.loadEnrolments();
  }

  onStatusFilterChange(val: string): void {
    this.statusFilter = val;
    this.loadEnrolments();
  }

  loadAll(): void {
    this.loading = true;
    forkJoin({
      batches: this.batchService.getAll(),
      enrolments: this.enrolmentService.getAll({
        batchId: this.batchFilter ? Number(this.batchFilter) : undefined,
        status: this.statusFilter || undefined,
      }),
    }).subscribe({
      next: ({ batches, enrolments }) => {
        this.batches = batches;
        this.enrolments = enrolments;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load enrolments.').message;
        this.loading = false;
      },
    });
  }

  loadEnrolments(): void {
    this.loading = true;
    this.enrolmentService
      .getAll({
        batchId: this.batchFilter ? Number(this.batchFilter) : undefined,
        status: this.statusFilter || undefined,
      })
      .subscribe({
        next: (data) => {
          this.enrolments = data;
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Failed to filter enrolments.').message;
          this.loading = false;
        },
      });
  }

  onEdited(updated: Enrolment): void {
    this.editingRow = null;
    this.successMessage = `Updated enrolment for ${updated.studentName} (${updated.status}).`;
    this.loadAll();
  }

  confirmWithdraw(): void {
    const target = this.withdrawTarget;
    if (!target) return;
    this.busy = true;
    this.enrolmentService.withdraw(target).subscribe({
      next: () => {
        this.busy = false;
        this.withdrawTarget = null;
        this.successMessage = `Withdrew ${target.studentName} from ${target.batchCode}.`;
        this.loadAll();
      },
      error: (err) => {
        this.busy = false;
        this.withdrawTarget = null;
        this.errorMessage = parseApiError(err, 'Unable to withdraw enrolment.').message;
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget;
    if (!target) return;
    this.busy = true;
    this.enrolmentService.delete(target.enrolmentId).subscribe({
      next: () => {
        this.busy = false;
        this.deleteTarget = null;
        this.successMessage = 'Enrolment record removed.';
        this.loadAll();
      },
      error: (err) => {
        this.busy = false;
        this.deleteTarget = null;
        this.errorMessage = parseApiError(err, 'Unable to delete enrolment.').message;
      },
    });
  }
}
