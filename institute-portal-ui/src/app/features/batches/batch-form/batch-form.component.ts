import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { BatchMode, BatchStatus } from '../../../core/models/batch.model';
import { Course } from '../../../core/models/course.model';
import { Trainer } from '../../../core/models/trainer.model';
import { BatchService } from '../../../core/services/batch.service';
import { CourseService } from '../../../core/services/course.service';
import { TrainerService } from '../../../core/services/trainer.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import {
  dateRangeValidator,
  getControlError,
  isInvalid,
  todayIsoDate,
} from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-batch-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './batch-form.component.html',
  styleUrl: './batch-form.component.css',
})
export class BatchFormComponent implements OnInit {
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
          this.errorMessage.set(
            parseApiError(err, 'Failed to load active courses or trainers.').message
          );
          this.loading.set(false);
        },
      });
    }
  }

  selectedCourseTitle(): string {
    const id = this.form.controls.courseId.value;
    return this.courses().find((c) => c.courseId === id)?.title ?? 'No course selected';
  }

  selectedTrainerName(): string {
    const id = this.form.controls.trainerId.value;
    return this.trainers().find((t) => t.trainerId === id)?.fullName ?? 'No trainer assigned';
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
