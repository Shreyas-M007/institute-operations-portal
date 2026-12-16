import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { CourseService } from '../../../core/services/course.service';
import { getControlError, isInvalid } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-course-form',
  standalone: false,
  templateUrl: './course-form.component.html',
  styleUrls: ['./course-form.component.css'],
})
export class CourseFormComponent implements OnInit {
  courseId: number | null = null;
  isEditMode = false;
  loading = false;
  saving = false;
  errorMessage: string | null = null;
  serverFieldErrors: Record<string, string> = {};

  form = this.fb.nonNullable.group({
    courseCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    category: ['', [Validators.required, Validators.maxLength(80)]],
    durationHours: [40, [Validators.required, Validators.min(1)]],
    fee: [0, [Validators.required, Validators.min(0)]],
    description: [''],
    active: [true],
  });

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private courseService: CourseService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.courseId = id;
      this.isEditMode = true;
      this.loading = true;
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
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Course not found.').message;
          this.loading = false;
        },
      });
    }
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
    const payload = {
      ...raw,
      description: raw.description.trim() || null,
    };

    const request$ = this.isEditMode
      ? this.courseService.update(this.courseId!, payload)
      : this.courseService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/courses', saved.courseId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save course.');
        this.errorMessage = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      },
    });
  }
}
