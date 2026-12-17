import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Enrolment } from '../../../core/models/enrolment.model';
import { BatchService } from '../../../core/services/batch.service';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getInitials } from '../../../shared/utils/form-helpers';
import { AttendanceEditorComponent } from '../../enrolments/attendance-editor/attendance-editor.component';

@Component({
  selector: 'app-batch-roster',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
    AttendanceEditorComponent,
  ],
  templateUrl: './batch-roster.component.html',
  styleUrl: './batch-roster.component.css',
})
export class BatchRosterComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly batchService = inject(BatchService);
  private readonly enrolmentService = inject(EnrolmentService);

  private batchId = 0;
  readonly batch = signal<Batch | null>(null);
  readonly roster = signal<Enrolment[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly editingRow = signal<Enrolment | null>(null);
  readonly withdrawTarget = signal<Enrolment | null>(null);
  readonly withdrawing = signal(false);

  readonly rosterStats = computed(() => {
    const rows = this.roster();
    const activeRows = rows.filter((r) => r.status === 'Enrolled' || r.status === 'Completed');
    const avgAttendance =
      activeRows.length > 0
        ? Math.round(
            (activeRows.reduce((sum, r) => sum + r.attendancePercentage, 0) / activeRows.length) *
              10
          ) / 10
        : 0;
    const goodStanding = activeRows.filter((r) => r.attendancePercentage >= 75).length;
    return {
      total: rows.length,
      avgAttendance,
      goodStanding,
      atRisk: activeRows.filter((r) => r.attendancePercentage < 50).length,
    };
  });

  initials(name: string): string {
    return getInitials(name);
  }

  ngOnInit(): void {
    this.batchId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadRoster();
  }

  loadRoster(): void {
    this.loading.set(true);
    forkJoin({
      batch: this.batchService.getById(this.batchId),
      roster: this.enrolmentService.getBatchRoster(this.batchId),
    }).subscribe({
      next: ({ batch, roster }) => {
        this.batch.set(batch);
        this.roster.set(roster);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load batch roster.').message);
        this.loading.set(false);
      },
    });
  }

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  onSaved(updated: Enrolment): void {
    this.editingRow.set(null);
    this.successMessage.set(
      `Updated ${updated.studentName} (${updated.status}, ${updated.attendancePercentage}% attendance).`
    );
    this.loadRoster();
  }

  confirmWithdraw(): void {
    const target = this.withdrawTarget();
    if (!target) return;
    this.withdrawing.set(true);
    this.enrolmentService.withdraw(target).subscribe({
      next: () => {
        this.withdrawing.set(false);
        this.withdrawTarget.set(null);
        this.successMessage.set(`${target.studentName} withdrawn. Active seat released.`);
        this.loadRoster();
      },
      error: (err) => {
        this.withdrawing.set(false);
        this.withdrawTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Failed to withdraw student.').message);
      },
    });
  }
}
