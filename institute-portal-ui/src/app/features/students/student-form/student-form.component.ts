import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { StudentStatus } from '../../../core/models/student.model';
import { StudentService } from '../../../core/services/student.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import {
  PHONE_PATTERN,
  getControlError,
  getInitials,
  isInvalid,
  todayIsoDate,
} from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './student-form.component.html',
  styleUrl: './student-form.component.css',
})
export class StudentFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly studentService = inject(StudentService);

  readonly studentId = signal<number | null>(null);
  readonly isEditMode = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly form = this.fb.nonNullable.group({
    studentCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    qualification: ['', [Validators.required, Validators.maxLength(100)]],
    registrationDate: [todayIsoDate(), [Validators.required]],
    status: ['Active' as StudentStatus, [Validators.required]],
  });

  initials(name: string): string {
    return getInitials(name || 'ST');
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.studentId.set(id);
      this.isEditMode.set(true);
      this.loading.set(true);
      this.studentService.getById(id).subscribe({
        next: (s) => {
          this.form.patchValue({
            studentCode: s.studentCode,
            fullName: s.fullName,
            email: s.email,
            phone: s.phone,
            qualification: s.qualification,
            registrationDate: s.registrationDate,
            status: s.status,
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Student not found.').message);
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
    const payload = this.form.getRawValue();

    const request$ = this.isEditMode()
      ? this.studentService.update(this.studentId()!, payload)
      : this.studentService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/students', saved.studentId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save student.');
        this.errorMessage.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }
}
