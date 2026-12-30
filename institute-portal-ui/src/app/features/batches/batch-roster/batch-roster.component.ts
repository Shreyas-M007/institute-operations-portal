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

  get batchQrUrl(): string {
    if (!this.batch) return '';
    const b = this.batch;
    const start = b.startDate.replace(/-/g, '');
    const endDate = new Date(`${b.endDate}T00:00:00`);
    endDate.setDate(endDate.getDate() + 1);
    const end = `${endDate.getFullYear()}${String(endDate.getMonth() + 1).padStart(2, '0')}${String(endDate.getDate()).padStart(2, '0')}`;

    const calParams = new URLSearchParams({
      action: 'TEMPLATE',
      text: `${b.batchCode} — ${b.courseTitle}`,
      dates: `${start}/${end}`,
      details: `Course: ${b.courseCode} (${b.courseTitle})\nTrainer: ${b.trainerName}\nMode: ${b.mode}\nSeats: ${b.enrolledCount}/${b.capacity} enrolled`,
      location: b.mode === 'Online' ? 'Online' : `${b.mode} Training Session`,
    });
    const calendarUrl = `https://calendar.google.com/calendar/render?${calParams.toString()}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(calendarUrl)}`;
  }

  printSheet(): void {
    window.print();
  }

  exportCsv(): void {
    if (!this.batch) return;
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Student Code', 'Student Name', 'Email', 'Enrolment Date', 'Attendance %', 'Status', 'Remarks'];
    const rows = this.roster.map((r) => [
      r.studentCode,
      r.studentName,
      r.studentEmail,
      r.enrolmentDate,
      r.attendancePercentage.toFixed(2),
      r.status,
      r.remarks ?? '',
    ]);
    const csv = [headers, ...rows].map((line) => line.map(esc).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.batch.batchCode}-roster.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
