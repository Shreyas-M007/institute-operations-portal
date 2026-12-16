import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { EnrolmentStatus } from '../../core/models/enrolment.model';
import { Student } from '../../core/models/student.model';
import { BatchService } from '../../core/services/batch.service';
import { EnrolmentService } from '../../core/services/enrolment.service';
import { StudentService } from '../../core/services/student.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { getControlError, isInvalid, todayIsoDate } from '../../shared/utils/form-helpers';

@Component({
  selector: 'app-enrolment-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AlertBanner, LoadingSpinner, StatusBadge],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/enrolments">Enrolments</a>
      <span aria-hidden="true">/</span>
      <span>New Enrolment</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">Enrol Student in Batch</h1>
        <p class="page-subtitle">Server-validated admission enforcing batch seat limits and duplicate enrolment checks.</p>
      </div>
      <a routerLink="/enrolments" class="btn btn-soft">All Enrolments</a>
    </div>

    <app-alert-banner
      type="error"
      [message]="errorMessage()"
      [fieldErrors]="serverFieldErrors()"
      (dismissed)="errorMessage.set(null)"
    />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading students and batches..." /></div>
    } @else {
      <div class="form-layout">
        <div class="surface-card">
          <div class="surface-card-body">
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="row g-3">
                <div class="col-12">
                  <label for="studentId" class="field-label">Student <span class="required-mark">*</span></label>
                  <select
                    id="studentId"
                    class="form-select"
                    formControlName="studentId"
                    [class.is-invalid]="invalid('studentId')"
                  >
                    <option [ngValue]="null">Select a registered student...</option>
                    @for (s of students(); track s.studentId) {
                      <option [ngValue]="s.studentId">
                        {{ s.studentCode }} — {{ s.fullName }} ({{ s.status }})
                      </option>
                    }
                  </select>
                  @if (err('studentId', 'Student'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-12">
                  <label for="batchId" class="field-label">Training Batch <span class="required-mark">*</span></label>
                  <select
                    id="batchId"
                    class="form-select"
                    formControlName="batchId"
                    (change)="onBatchChange()"
                    [class.is-invalid]="invalid('batchId')"
                  >
                    <option [ngValue]="null">Select a training batch...</option>
                    @for (b of batches(); track b.batchId) {
                      <option [ngValue]="b.batchId">
                        {{ b.batchCode }} — {{ b.courseTitle }} ({{ b.enrolledCount }}/{{ b.capacity }} · {{ b.remainingSeats }} left)
                      </option>
                    }
                  </select>
                  @if (err('batchId', 'Batch'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="enrolmentDate" class="field-label">Enrolment Date <span class="required-mark">*</span></label>
                  <input
                    id="enrolmentDate"
                    type="date"
                    class="form-control"
                    formControlName="enrolmentDate"
                    [class.is-invalid]="invalid('enrolmentDate')"
                  />
                  @if (err('enrolmentDate', 'Enrolment date'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="status" class="field-label">Initial Status <span class="required-mark">*</span></label>
                  <select id="status" class="form-select" formControlName="status" [class.is-invalid]="invalid('status')">
                    <option value="Enrolled">Enrolled</option>
                    <option value="Waitlisted">Waitlisted</option>
                    <option value="Completed">Completed</option>
                    <option value="Withdrawn">Withdrawn</option>
                  </select>
                </div>

                <div class="col-md-4">
                  <label for="attendancePercentage" class="field-label">Attendance % (0–100)</label>
                  <input
                    id="attendancePercentage"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    class="form-control"
                    formControlName="attendancePercentage"
                    [class.is-invalid]="invalid('attendancePercentage')"
                  />
                  @if (err('attendancePercentage', 'Attendance percentage'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-12">
                  <label for="remarks" class="field-label">Remarks</label>
                  <textarea
                    id="remarks"
                    rows="3"
                    maxlength="255"
                    class="form-control"
                    formControlName="remarks"
                    placeholder="Optional admission or waitlist notes..."
                  ></textarea>
                </div>
              </div>

              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <a routerLink="/enrolments" class="btn btn-soft">Cancel</a>
                <button type="submit" class="btn btn-brand" [disabled]="form.invalid || saving()">
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  }
                  Enrol Student
                </button>
              </div>
            </form>
          </div>
        </div>

        <aside class="guide-panel">
          @if (selectedBatch(); as b) {
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="mono-code">{{ b.batchCode }}</span>
              <app-status-badge [status]="b.status" />
            </div>
            <h2 class="h6 fw-bold mb-1">{{ b.courseTitle }}</h2>
            <p class="small text-muted mb-3">
              Trainer: {{ b.trainerName }}<br />
              {{ b.startDate }} &rarr; {{ b.endDate }} · {{ b.mode }}
            </p>

            <div class="d-flex justify-content-between small tabular-nums mb-1">
              <span class="fw-semibold">{{ b.enrolledCount }} / {{ b.capacity }} seats filled</span>
              <span [class]="b.remainingSeats === 0 ? 'text-danger fw-bold' : 'text-success fw-bold'">
                {{ b.remainingSeats }} left
              </span>
            </div>
            <div class="meter-track mb-3">
              <div
                class="meter-fill"
                [class.full]="b.remainingSeats === 0"
                [style.width.%]="utilization(b.enrolledCount, b.capacity)"
              ></div>
            </div>

            @if (b.remainingSeats === 0) {
              <div class="small text-danger fw-medium p-2 rounded bg-white border border-danger-subtle">
                This batch is at maximum capacity. Submitting as <strong>Enrolled</strong> will be rejected by Spring Boot (HTTP 409); select <strong>Waitlisted</strong> to queue the learner.
              </div>
            } @else {
              <div class="small text-muted">
                {{ b.waitlistedCount }} student(s) currently waitlisted.
              </div>
            }
          } @else {
            <h2 class="h6 fw-bold mb-2">Capacity &amp; Admission Rules</h2>
            <ul class="small text-muted ps-3 mb-0 d-flex flex-column gap-2">
              <li>Select a batch to preview live seat occupancy and remaining capacity.</li>
              <li><strong>BR-01:</strong> Server rejects <code>Enrolled</code> submissions once active seats reach capacity (<code>409 Conflict</code>).</li>
              <li><strong>BR-02:</strong> Students cannot hold duplicate active (<code>Enrolled</code> or <code>Waitlisted</code>) records in the same batch.</li>
            </ul>
          }
        </aside>
      </div>
    }
  `,
})
export class EnrolmentForm implements OnInit {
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
