import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { EnrolmentStatus } from '../../../core/models/enrolment.model';
import { Student } from '../../../core/models/student.model';
import { BatchService } from '../../../core/services/batch.service';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { StudentService } from '../../../core/services/student.service';
import { getControlError, isInvalid, todayIsoDate } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-enrolment-form',
  standalone: false,
  templateUrl: './enrolment-form.component.html',
  styleUrls: ['./enrolment-form.component.css'],
})
export class EnrolmentFormComponent implements OnInit {
  students: Student[] = [];
  batches: Batch[] = [];
  selectedBatchId: number | null = null;
  loading = true;
  saving = false;
  errorMessage: string | null = null;
  serverFieldErrors: Record<string, string> = {};

  form = this.fb.group({
    studentId: [null as number | null, [Validators.required]],
    batchId: [null as number | null, [Validators.required]],
    enrolmentDate: [todayIsoDate(), [Validators.required]],
    status: ['Enrolled' as EnrolmentStatus, [Validators.required]],
    attendancePercentage: [0, [Validators.min(0), Validators.max(100)]],
    remarks: [''],
  });

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private studentService: StudentService,
    private batchService: BatchService,
    private enrolmentService: EnrolmentService
  ) {}

  get selectedBatch(): Batch | null {
    return this.selectedBatchId == null
      ? null
      : this.batches.find((b) => b.batchId === this.selectedBatchId) ?? null;
  }

  ngOnInit(): void {
    const batchParam = this.route.snapshot.queryParamMap.get('batchId');
    const studentParam = this.route.snapshot.queryParamMap.get('studentId');

    forkJoin({
      students: this.studentService.getAll(),
      batches: this.batchService.getAll(),
    }).subscribe({
      next: ({ students, batches }) => {
        this.students = students;
        this.batches = batches;
        if (studentParam) {
          this.form.patchValue({ studentId: Number(studentParam) });
        }
        if (batchParam) {
          const id = Number(batchParam);
          this.form.patchValue({ batchId: id });
          this.selectedBatchId = id;
        }
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load students or batches.').message;
        this.loading = false;
      },
    });
  }

  onBatchChange(): void {
    const val = this.form.get('batchId')?.value;
    this.selectedBatchId = val == null ? null : Number(val);
  }

  utilization(enrolled: number, capacity: number): number {
    if (!capacity || capacity <= 0) return 0;
    return Math.min(100, Math.round((enrolled / capacity) * 100));
  }

  invalid(field: string): boolean {
    return isInvalid(this.form, field) || !!this.serverFieldErrors[field];
  }

  err(field: string, label: string): string | null {
    return getControlError(this.form, field, label, this.serverFieldErrors);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving = true;
    this.errorMessage = null;
    this.serverFieldErrors = {};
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
          this.saving = false;
          this.router.navigate(['/batches', saved.batchId, 'roster']);
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Enrolment rejected.');
          this.errorMessage = parsed.message;
          this.serverFieldErrors = parsed.fieldErrors;
          this.saving = false;
        },
      });
  }
}
