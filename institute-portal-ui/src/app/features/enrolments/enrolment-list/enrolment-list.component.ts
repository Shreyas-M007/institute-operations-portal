import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Enrolment } from '../../../core/models/enrolment.model';
import { BatchService } from '../../../core/services/batch.service';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getInitials } from '../../../shared/utils/form-helpers';
import { AttendanceEditorComponent } from '../attendance-editor/attendance-editor.component';

@Component({
  selector: 'app-enrolment-list',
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
    AttendanceEditorComponent,
  ],
  templateUrl: './enrolment-list.component.html',
  styleUrl: './enrolment-list.component.css',
})
export class EnrolmentListComponent implements OnInit {
  private readonly enrolmentService = inject(EnrolmentService);
  private readonly batchService = inject(BatchService);

  readonly enrolments = signal<Enrolment[]>([]);
  readonly batches = signal<Batch[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly batchFilter = signal('');
  readonly statusFilter = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly editingRow = signal<Enrolment | null>(null);
  readonly withdrawTarget = signal<Enrolment | null>(null);
  readonly deleteTarget = signal<Enrolment | null>(null);
  readonly busy = signal(false);

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Enrolled', value: 'Enrolled' },
    { label: 'Waitlisted', value: 'Waitlisted' },
    { label: 'Completed', value: 'Completed' },
    { label: 'Withdrawn', value: 'Withdrawn' },
  ];

  readonly filteredEnrolments = computed(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.enrolments();
    return this.enrolments().filter(
      (e) =>
        e.studentName.toLowerCase().includes(q) ||
        e.studentCode.toLowerCase().includes(q) ||
        e.batchCode.toLowerCase().includes(q) ||
        e.courseTitle.toLowerCase().includes(q)
    );
  });

  readonly stats = computed(() => {
    const list = this.enrolments();
    return {
      enrolled: list.filter((e) => e.status === 'Enrolled').length,
      waitlisted: list.filter((e) => e.status === 'Waitlisted').length,
      completed: list.filter((e) => e.status === 'Completed').length,
      withdrawn: list.filter((e) => e.status === 'Withdrawn').length,
    };
  });

  initials(name: string): string {
    return getInitials(name);
  }

  ngOnInit(): void {
    this.loadAll();
  }

  onBatchFilterChange(val: string): void {
    this.batchFilter.set(val);
    this.loadEnrolments();
  }

  onStatusFilterChange(val: string): void {
    this.statusFilter.set(val);
    this.loadEnrolments();
  }

  loadAll(): void {
    this.loading.set(true);
    forkJoin({
      batches: this.batchService.getAll(),
      enrolments: this.enrolmentService.getAll({
        batchId: this.batchFilter() ? Number(this.batchFilter()) : undefined,
        status: this.statusFilter() || undefined,
      }),
    }).subscribe({
      next: ({ batches, enrolments }) => {
        this.batches.set(batches);
        this.enrolments.set(enrolments);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load enrolments.').message);
        this.loading.set(false);
      },
    });
  }

  loadEnrolments(): void {
    this.loading.set(true);
    this.enrolmentService
      .getAll({
        batchId: this.batchFilter() ? Number(this.batchFilter()) : undefined,
        status: this.statusFilter() || undefined,
      })
      .subscribe({
        next: (data) => {
          this.enrolments.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Failed to filter enrolments.').message);
          this.loading.set(false);
        },
      });
  }

  onEdited(updated: Enrolment): void {
    this.editingRow.set(null);
    this.successMessage.set(`Updated enrolment for ${updated.studentName} (${updated.status}).`);
    this.loadAll();
  }

  confirmWithdraw(): void {
    const target = this.withdrawTarget();
    if (!target) return;
    this.busy.set(true);
    this.enrolmentService.withdraw(target).subscribe({
      next: () => {
        this.busy.set(false);
        this.withdrawTarget.set(null);
        this.successMessage.set(`Withdrew ${target.studentName} from ${target.batchCode}.`);
        this.loadAll();
      },
      error: (err) => {
        this.busy.set(false);
        this.withdrawTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Unable to withdraw enrolment.').message);
      },
    });
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.busy.set(true);
    this.enrolmentService.delete(target.enrolmentId).subscribe({
      next: () => {
        this.busy.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set('Enrolment record removed.');
        this.loadAll();
      },
      error: (err) => {
        this.busy.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Unable to delete enrolment.').message);
      },
    });
  }
}
