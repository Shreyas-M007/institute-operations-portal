import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Enrolment } from '../../../core/models/enrolment.model';
import { BatchService } from '../../../core/services/batch.service';
import { EnrolmentService } from '../../../core/services/enrolment.service';

@Component({
  selector: 'app-batch-roster',
  standalone: false,
  templateUrl: './batch-roster.component.html',
  styleUrls: ['./batch-roster.component.css'],
})
export class BatchRosterComponent implements OnInit {
  private batchId = 0;
  batch: Batch | null = null;
  roster: Enrolment[] = [];
  loading = true;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  editingRow: Enrolment | null = null;
  withdrawTarget: Enrolment | null = null;
  withdrawing = false;

  constructor(
    private route: ActivatedRoute,
    private batchService: BatchService,
    private enrolmentService: EnrolmentService
  ) {}

  ngOnInit(): void {
    this.batchId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadRoster();
  }

  loadRoster(): void {
    this.loading = true;
    forkJoin({
      batch: this.batchService.getById(this.batchId),
      roster: this.enrolmentService.getBatchRoster(this.batchId),
    }).subscribe({
      next: ({ batch, roster }) => {
        this.batch = batch;
        this.roster = roster;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load batch roster.').message;
        this.loading = false;
      },
    });
  }

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  onSaved(updated: Enrolment): void {
    this.editingRow = null;
    this.successMessage = `Updated ${updated.studentName} (${updated.status}, ${updated.attendancePercentage}% attendance).`;
    this.loadRoster();
  }

  confirmWithdraw(): void {
    const target = this.withdrawTarget;
    if (!target) return;
    this.withdrawing = true;
    this.enrolmentService.withdraw(target).subscribe({
      next: () => {
        this.withdrawing = false;
        this.withdrawTarget = null;
        this.successMessage = `${target.studentName} withdrawn. Active seat released.`;
        this.loadRoster();
      },
      error: (err) => {
        this.withdrawing = false;
        this.withdrawTarget = null;
        this.errorMessage = parseApiError(err, 'Failed to withdraw student.').message;
      },
    });
  }
}
