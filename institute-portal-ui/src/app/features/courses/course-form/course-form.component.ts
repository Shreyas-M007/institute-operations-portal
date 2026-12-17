import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { CourseService } from '../../../core/services/course.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getControlError, isInvalid } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-course-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './course-form.component.html',
  styleUrl: './course-form.component.css',
})
export class CourseFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);

  readonly courseId = signal<number | null>(null);
  readonly isEditMode = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly form = this.fb.nonNullable.group({
    courseCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    category: ['', [Validators.required, Validators.maxLength(80)]],
    durationHours: [40, [Validators.required, Validators.min(1)]],
    fee: [0, [Validators.required, Validators.min(0)]],
    description: [''],
    active: [true],
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.courseId.set(id);
      this.isEditMode.set(true);
      this.loading.set(true);
      this.courseService.getById(id).subscribe({
        next: (c) => {
          this.form.patchValue({
            courseCode: c.courseCode,
            title: c.title,
            category: c.category,
            durationHours: c.durationHours,
            fee: c.fee,
            description: c.description ?? '',
            active: c.active,
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Course not found.').message);
          this.loading.set(false);
        },
      });
    }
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
    const payload = {
      ...raw,
      description: raw.description.trim() || null,
    };

    const request$ = this.isEditMode()
      ? this.courseService.update(this.courseId()!, payload)
      : this.courseService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/courses', saved.courseId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save course.');
        this.errorMessage.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }
}
