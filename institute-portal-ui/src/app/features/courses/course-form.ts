import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { CourseService } from '../../core/services/course.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { getControlError, isInvalid } from '../../shared/utils/form-helpers';

@Component({
  selector: 'app-course-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBanner, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/courses">Courses</a>
      <span aria-hidden="true">/</span>
      <span>{{ isEditMode() ? 'Edit Course' : 'New Course' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isEditMode() ? 'Edit Course' : 'Add New Course' }}</h1>
        <p class="page-subtitle">Define course code, instructional hours, fee, and availability.</p>
      </div>
      <a routerLink="/courses" class="btn btn-soft">All Courses</a>
    </div>

    <app-alert-banner
      type="error"
      [message]="errorMessage()"
      [fieldErrors]="serverFieldErrors()"
      (dismissed)="errorMessage.set(null)"
    />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading course..." /></div>
    } @else {
      <div class="form-layout">
        <div class="surface-card">
          <div class="surface-card-body">
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="row g-3">
                <div class="col-md-4">
                  <label for="courseCode" class="field-label">Course Code <span class="required-mark">*</span></label>
                  <input
                    id="courseCode"
                    type="text"
                    class="form-control"
                    formControlName="courseCode"
                    placeholder="e.g. JFS-101"
                    [class.is-invalid]="invalid('courseCode')"
                  />
                  @if (err('courseCode', 'Course code'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-8">
                  <label for="title" class="field-label">Course Title <span class="required-mark">*</span></label>
                  <input
                    id="title"
                    type="text"
                    class="form-control"
                    formControlName="title"
                    placeholder="e.g. Java Full Stack Engineering"
                    [class.is-invalid]="invalid('title')"
                  />
                  @if (err('title', 'Title'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="category" class="field-label">Category <span class="required-mark">*</span></label>
                  <input
                    id="category"
                    type="text"
                    class="form-control"
                    formControlName="category"
                    placeholder="e.g. Software Engineering"
                    [class.is-invalid]="invalid('category')"
                  />
                  @if (err('category', 'Category'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="durationHours" class="field-label">Duration (Hours) <span class="required-mark">*</span></label>
                  <input
                    id="durationHours"
                    type="number"
                    min="1"
                    class="form-control"
                    formControlName="durationHours"
                    [class.is-invalid]="invalid('durationHours')"
                  />
                  @if (err('durationHours', 'Duration hours'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="fee" class="field-label">Course Fee <span class="required-mark">*</span></label>
                  <input
                    id="fee"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control"
                    formControlName="fee"
                    [class.is-invalid]="invalid('fee')"
                  />
                  @if (err('fee', 'Fee'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-12">
                  <label for="description" class="field-label">Description</label>
                  <textarea
                    id="description"
                    rows="3"
                    class="form-control"
                    formControlName="description"
                    placeholder="Key modules and syllabus summary..."
                  ></textarea>
                </div>

                <div class="col-12">
                  <div class="form-check form-switch">
                    <input id="active" type="checkbox" class="form-check-input" formControlName="active" />
                    <label for="active" class="form-check-label fw-medium">Course is active for new batch scheduling</label>
                  </div>
                </div>
              </div>

              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <a routerLink="/courses" class="btn btn-soft">Cancel</a>
                <button type="submit" class="btn btn-brand" [disabled]="form.invalid || saving()">
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  }
                  {{ isEditMode() ? 'Update Course' : 'Save Course' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <aside class="guide-panel">
          <h2 class="h6 fw-bold mb-2">Catalogue Standards</h2>
          <ul class="small text-muted ps-3 mb-0 d-flex flex-column gap-2">
            <li><strong>Course Code</strong> must be 3–20 characters and unique across the institute.</li>
            <li><strong>Duration</strong> must be at least 1 hour; <strong>Fee</strong> cannot be negative.</li>
            <li>Inactive courses remain visible in historical batches but are hidden from new batch scheduling.</li>
          </ul>
        </aside>
      </div>
    }
  `,
})
export class CourseForm implements OnInit {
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
