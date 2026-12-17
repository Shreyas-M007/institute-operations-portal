import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { EnrolmentStatus } from '../../../core/models/enrolment.model';
import { Student } from '../../../core/models/student.model';
import { BatchService } from '../../../core/services/batch.service';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { StudentService } from '../../../core/services/student.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getControlError, isInvalid, todayIsoDate } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-enrolment-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './enrolment-form.component.html',
  styleUrl: './enrolment-form.component.css',
})
export class EnrolmentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly studentService = inject(StudentService);
  private readonly batchService = inject(BatchService);
  private readonly enrolmentService = inject(EnrolmentService);

  readonly students = signal<Student[]>([]);
  readonly batches = signal<Batch[]>([]);
  readonly selectedBatchId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly selectedBatch = computed(() => {
    const id = this.selectedBatchId();
    return id == null ? null : this.batches().find((b) => b.batchId === id) ?? null;
  });

  readonly form = this.fb.group({
    studentId: [null as number | null, [Validators.required]],
    batchId: [null as number | null, [Validators.required]],
    enrolmentDate: [todayIsoDate(), [Validators.required]],
    status: ['Enrolled' as EnrolmentStatus, [Validators.required]],
    attendancePercentage: [0, [Validators.min(0), Validators.max(100)]],
    remarks: [''],
  });

  ngOnInit(): void {
    const batchParam = this.route.snapshot.queryParamMap.get('batchId');
    const studentParam = this.route.snapshot.queryParamMap.get('studentId');

    forkJoin({
      students: this.studentService.getAll(),
      batches: this.batchService.getAll(),
    }).subscribe({
      next: ({ students, batches }) => {
        this.students.set(students);
        this.batches.set(batches);
        if (studentParam) {
          this.form.patchValue({ studentId: Number(studentParam) });
        }
        if (batchParam) {
          const id = Number(batchParam);
          this.form.patchValue({ batchId: id });
          this.selectedBatchId.set(id);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load students or batches.').message);
        this.loading.set(false);
      },
    });
  }

  onBatchChange(): void {
    const val = this.form.get('batchId')?.value;
    this.selectedBatchId.set(val == null ? null : Number(val));
  }

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  invalid(field: string): boolean {
    return isInvalid(this.form, field) || !!this.serverFieldErrors()[field];
  }

  err(field: string, label: string): string | null {
    return getControlError(this.form, field, label, this.serverFieldErrors());
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving.set(true);
    this.errorMessage.set(null);
    this.serverFieldErrors.set({});
    const raw = this.form.getRawValue();

    this.enrolmentService
      .create({
        studentId: Number(raw.studentId),
        batchId: Number(raw.batchId),
        enrolmentDate: raw.enrolmentDate || todayIsoDate(),
        status: raw.status ?? 'Enrolled',
        attendancePercentage: Number(raw.attendancePercentage ?? 0),
        remarks: raw.remarks?.trim() || null,
      })
      .subscribe({
        next: (saved) => {
          this.saving.set(false);
          this.router.navigate(['/batches', saved.batchId, 'roster']);
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Enrolment rejected.');
          this.errorMessage.set(parsed.message);
          this.serverFieldErrors.set(parsed.fieldErrors);
          this.saving.set(false);
        },
      });
  }
}
