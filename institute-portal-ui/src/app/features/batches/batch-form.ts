import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../core/models/api-error.model';
import { BatchMode, BatchStatus } from '../../core/models/batch.model';
import { Course } from '../../core/models/course.model';
import { Trainer } from '../../core/models/trainer.model';
import { BatchService } from '../../core/services/batch.service';
import { CourseService } from '../../core/services/course.service';
import { TrainerService } from '../../core/services/trainer.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import {
  dateRangeValidator,
  getControlError,
  isInvalid,
  todayIsoDate,
} from '../../shared/utils/form-helpers';

@Component({
  selector: 'app-batch-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBanner, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/batches">Batches</a>
      <span aria-hidden="true">/</span>
      <span>{{ isEditMode() ? 'Edit Batch' : 'Schedule Batch' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isEditMode() ? 'Edit Training Batch' : 'Schedule New Batch' }}</h1>
        <p class="page-subtitle">Assign an active course and trainer, configure dates, mode, and seat capacity.</p>
      </div>
      <a routerLink="/batches" class="btn btn-soft">All Batches</a>
    </div>

    <app-alert-banner
      type="error"
      [message]="errorMessage()"
      [fieldErrors]="serverFieldErrors()"
      (dismissed)="errorMessage.set(null)"
    />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading batch options..." /></div>
    } @else {
      <div class="form-layout">
        <div class="surface-card">
          <div class="surface-card-body">
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="row g-3">
                <div class="col-md-4">
                  <label for="batchCode" class="field-label">Batch Code <span class="required-mark">*</span></label>
                  <input
                    id="batchCode"
                    type="text"
                    class="form-control"
                    formControlName="batchCode"
                    placeholder="e.g. BATCH-2026-JFS-06"
                    [class.is-invalid]="invalid('batchCode')"
                  />
                  @if (err('batchCode', 'Batch code'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="courseId" class="field-label">Course <span class="required-mark">*</span></label>
                  <select
                    id="courseId"
                    class="form-select"
                    formControlName="courseId"
                    [class.is-invalid]="invalid('courseId')"
                  >
                    <option [ngValue]="null">Select a course...</option>
                    @for (c of courses(); track c.courseId) {
                      <option [ngValue]="c.courseId">
                        {{ c.courseCode }} — {{ c.title }} {{ c.active ? '' : '(Inactive)' }}
                      </option>
                    }
                  </select>
                  @if (err('courseId', 'Course'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="trainerId" class="field-label">Trainer <span class="required-mark">*</span></label>
                  <select
                    id="trainerId"
                    class="form-select"
                    formControlName="trainerId"
                    [class.is-invalid]="invalid('trainerId')"
                  >
                    <option [ngValue]="null">Select a trainer...</option>
                    @for (t of trainers(); track t.trainerId) {
                      <option [ngValue]="t.trainerId">
                        {{ t.trainerCode }} — {{ t.fullName }} {{ t.active ? '' : '(Inactive)' }}
                      </option>
                    }
                  </select>
                  @if (err('trainerId', 'Trainer'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-6">
                  <label for="startDate" class="field-label">Start Date <span class="required-mark">*</span></label>
                  <input
                    id="startDate"
                    type="date"
                    class="form-control"
                    formControlName="startDate"
                    [class.is-invalid]="invalid('startDate')"
                  />
                  @if (err('startDate', 'Start date'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-6">
                  <label for="endDate" class="field-label">End Date <span class="required-mark">*</span></label>
                  <input
                    id="endDate"
                    type="date"
                    class="form-control"
                    formControlName="endDate"
                    [class.is-invalid]="invalid('endDate') || hasDateRangeError()"
                  />
                  @if (hasDateRangeError()) {
                    <span class="field-error">End date must be on or after start date.</span>
                  } @else if (err('endDate', 'End date'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="mode" class="field-label">Delivery Mode <span class="required-mark">*</span></label>
                  <select id="mode" class="form-select" formControlName="mode" [class.is-invalid]="invalid('mode')">
                    <option value="Classroom">Classroom</option>
                    <option value="Online">Online</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                <div class="col-md-4">
                  <label for="capacity" class="field-label">Seat Capacity <span class="required-mark">*</span></label>
                  <input
                    id="capacity"
                    type="number"
                    min="1"
                    step="1"
                    class="form-control"
                    formControlName="capacity"
                    [class.is-invalid]="invalid('capacity')"
                  />
                  @if (err('capacity', 'Capacity'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="status" class="field-label">Batch Status <span class="required-mark">*</span></label>
                  <select id="status" class="form-select" formControlName="status" [class.is-invalid]="invalid('status')">
                    <option value="Scheduled">Scheduled</option>
                    <option value="Running">Running</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <a routerLink="/batches" class="btn btn-soft">Cancel</a>
                <button type="submit" class="btn btn-brand" [disabled]="form.invalid || saving()">
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  }
                  {{ isEditMode() ? 'Update Batch' : 'Save Batch' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <aside class="guide-panel">
          <h2 class="h6 fw-bold mb-2">Scheduling Rules</h2>
          <ul class="small text-muted ps-3 mb-0 d-flex flex-column gap-2">
            <li>Only <strong>active</strong> courses and trainers can be allocated to new cohorts.</li>
            <li><strong>End Date</strong> must be on or after <strong>Start Date</strong>.</li>
            <li>When editing an active batch, seat capacity cannot be reduced below current enrolled learners.</li>
          </ul>
        </aside>
      </div>
    }
  `,
})
export class BatchForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly batchService = inject(BatchService);
  private readonly courseService = inject(CourseService);
  private readonly trainerService = inject(TrainerService);

  readonly batchId = signal<number | null>(null);
  readonly isEditMode = signal(false);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly courses = signal<Course[]>([]);
  readonly trainers = signal<Trainer[]>([]);
  readonly errorMessage = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly form = this.fb.group(
    {
      batchCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(25)]],
      courseId: [null as number | null, [Validators.required]],
      trainerId: [null as number | null, [Validators.required]],
      startDate: [todayIsoDate(), [Validators.required]],
      endDate: [todayIsoDate(), [Validators.required]],
      mode: ['Classroom' as BatchMode, [Validators.required]],
      capacity: [20, [Validators.required, Validators.min(1), Validators.pattern(/^[1-9][0-9]*$/)]],
      status: ['Scheduled' as BatchStatus, [Validators.required]],
    },
    { validators: dateRangeValidator('startDate', 'endDate') }
  );

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const preselectedCourse = this.route.snapshot.queryParamMap.get('courseId');

    if (idParam) {
      const id = Number(idParam);
      this.batchId.set(id);
      this.isEditMode.set(true);
      forkJoin({
        courses: this.courseService.getAll(),
        trainers: this.trainerService.getAll(),
        batch: this.batchService.getById(id),
      }).subscribe({
        next: ({ courses, trainers, batch }) => {
          this.courses.set(courses.filter((c) => c.active || c.courseId === batch.courseId));
          this.trainers.set(trainers.filter((t) => t.active || t.trainerId === batch.trainerId));
          this.form.patchValue({
            batchCode: batch.batchCode,
            courseId: batch.courseId,
            trainerId: batch.trainerId,
            startDate: batch.startDate,
            endDate: batch.endDate,
            mode: batch.mode,
            capacity: batch.capacity,
            status: batch.status,
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Failed to load batch details.').message);
          this.loading.set(false);
        },
      });
    } else {
      forkJoin({
        courses: this.courseService.getAll(undefined, true),
        trainers: this.trainerService.getAll(undefined, true),
      }).subscribe({
        next: ({ courses, trainers }) => {
          this.courses.set(courses);
          this.trainers.set(trainers);
          if (preselectedCourse) {
            this.form.patchValue({ courseId: Number(preselectedCourse) });
          }
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Failed to load active courses or trainers.').message);
          this.loading.set(false);
        },
      });
    }
  }

  invalid(field: string): boolean {
    return isInvalid(this.form, field) || !!this.serverFieldErrors()[field];
  }

  hasDateRangeError(): boolean {
    const end = this.form.get('endDate');
    return (
      this.form.hasError('dateRangeInvalid') &&
      !!end &&
      (end.dirty || end.touched || this.form.touched)
    );
  }

  err(field: string, label: string): string | null {
    return getControlError(this.form, field, label, this.serverFieldErrors());
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set(null);
    this.serverFieldErrors.set({});

    const payload = {
      batchCode: raw.batchCode!,
      courseId: Number(raw.courseId),
      trainerId: Number(raw.trainerId),
      startDate: raw.startDate!,
      endDate: raw.endDate!,
      mode: raw.mode!,
      capacity: Number(raw.capacity),
      status: raw.status!,
    };

    const request$ = this.isEditMode()
      ? this.batchService.update(this.batchId()!, payload)
      : this.batchService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/batches', saved.batchId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save batch.');
        this.errorMessage.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }
}
