import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { parseApiError } from '../../../core/models/api-error.model';
import { BatchMode, BatchStatus } from '../../../core/models/batch.model';
import { Course } from '../../../core/models/course.model';
import { Trainer } from '../../../core/models/trainer.model';
import { BatchService } from '../../../core/services/batch.service';
import { CourseService } from '../../../core/services/course.service';
import { TrainerService } from '../../../core/services/trainer.service';
import {
  dateRangeValidator,
  getControlError,
  isInvalid,
  todayIsoDate,
} from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-batch-form',
  standalone: false,
  templateUrl: './batch-form.component.html',
  styleUrls: ['./batch-form.component.css'],
})
export class BatchFormComponent implements OnInit {
  batchId: number | null = null;
  isEditMode = false;
  loading = true;
  saving = false;
  courses: Course[] = [];
  trainers: Trainer[] = [];
  errorMessage: string | null = null;
  serverFieldErrors: Record<string, string> = {};

  form = this.fb.group(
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

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private batchService: BatchService,
    private courseService: CourseService,
    private trainerService: TrainerService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const preselectedCourse = this.route.snapshot.queryParamMap.get('courseId');

    if (idParam) {
      const id = Number(idParam);
      this.batchId = id;
      this.isEditMode = true;
      forkJoin({
        courses: this.courseService.getAll(),
        trainers: this.trainerService.getAll(),
        batch: this.batchService.getById(id),
      }).subscribe({
        next: ({ courses, trainers, batch }) => {
          this.courses = courses.filter((c) => c.active || c.courseId === batch.courseId);
          this.trainers = trainers.filter((t) => t.active || t.trainerId === batch.trainerId);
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
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Failed to load batch details.').message;
          this.loading = false;
        },
      });
    } else {
      forkJoin({
        courses: this.courseService.getAll(undefined, true),
        trainers: this.trainerService.getAll(undefined, true),
      }).subscribe({
        next: ({ courses, trainers }) => {
          this.courses = courses;
          this.trainers = trainers;
          if (preselectedCourse) {
            this.form.patchValue({ courseId: Number(preselectedCourse) });
          }
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Failed to load active courses or trainers.').message;
          this.loading = false;
        },
      });
    }
  }

  invalid(field: string): boolean {
    return isInvalid(this.form, field) || !!this.serverFieldErrors[field];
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
    return getControlError(this.form, field, label, this.serverFieldErrors);
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const raw = this.form.getRawValue();
    this.saving = true;
    this.errorMessage = null;
    this.serverFieldErrors = {};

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

    const request$ = this.isEditMode
      ? this.batchService.update(this.batchId!, payload)
      : this.batchService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/batches', saved.batchId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save batch.');
        this.errorMessage = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      },
    });
  }
}
