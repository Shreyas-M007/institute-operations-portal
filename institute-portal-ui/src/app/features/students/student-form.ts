import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { StudentStatus } from '../../core/models/student.model';
import { StudentService } from '../../core/services/student.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import {
  PHONE_PATTERN,
  getControlError,
  isInvalid,
  todayIsoDate,
} from '../../shared/utils/form-helpers';

@Component({
  selector: 'app-student-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBanner, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/students">Students</a>
      <span aria-hidden="true">/</span>
      <span>{{ isEditMode() ? 'Edit Student' : 'Register Student' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isEditMode() ? 'Edit Student' : 'Register Student' }}</h1>
        <p class="page-subtitle">Capture student identity, contact details, academic background, and status.</p>
      </div>
      <a routerLink="/students" class="btn btn-soft">All Students</a>
    </div>

    <app-alert-banner
      type="error"
      [message]="errorMessage()"
      [fieldErrors]="serverFieldErrors()"
      (dismissed)="errorMessage.set(null)"
    />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading student..." /></div>
    } @else {
      <div class="form-layout">
        <div class="surface-card">
          <div class="surface-card-body">
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="row g-3">
                <div class="col-md-4">
                  <label for="studentCode" class="field-label">Student Code <span class="required-mark">*</span></label>
                  <input
                    id="studentCode"
                    type="text"
                    class="form-control"
                    formControlName="studentCode"
                    placeholder="e.g. STU-2026-009"
                    [class.is-invalid]="invalid('studentCode')"
                  />
                  @if (err('studentCode', 'Student code'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-8">
                  <label for="fullName" class="field-label">Full Name <span class="required-mark">*</span></label>
                  <input
                    id="fullName"
                    type="text"
                    class="form-control"
                    formControlName="fullName"
                    placeholder="e.g. Aarav Mehta"
                    [class.is-invalid]="invalid('fullName')"
                  />
                  @if (err('fullName', 'Full name'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-6">
                  <label for="email" class="field-label">Email <span class="required-mark">*</span></label>
                  <input
                    id="email"
                    type="email"
                    class="form-control"
                    formControlName="email"
                    placeholder="student@student.example"
                    [class.is-invalid]="invalid('email')"
                  />
                  @if (err('email', 'Email'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-6">
                  <label for="phone" class="field-label">Phone (10–15 digits) <span class="required-mark">*</span></label>
                  <input
                    id="phone"
                    type="text"
                    class="form-control"
                    formControlName="phone"
                    placeholder="e.g. 9880100001"
                    [class.is-invalid]="invalid('phone')"
                  />
                  @if (err('phone', 'Phone'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-5">
                  <label for="qualification" class="field-label">Qualification <span class="required-mark">*</span></label>
                  <input
                    id="qualification"
                    type="text"
                    class="form-control"
                    formControlName="qualification"
                    placeholder="e.g. B.E. Computer Science"
                    [class.is-invalid]="invalid('qualification')"
                  />
                  @if (err('qualification', 'Qualification'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-4">
                  <label for="registrationDate" class="field-label">Registration Date <span class="required-mark">*</span></label>
                  <input
                    id="registrationDate"
                    type="date"
                    class="form-control"
                    formControlName="registrationDate"
                    [class.is-invalid]="invalid('registrationDate')"
                  />
                  @if (err('registrationDate', 'Registration date'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-md-3">
                  <label for="status" class="field-label">Status <span class="required-mark">*</span></label>
                  <select id="status" class="form-select" formControlName="status" [class.is-invalid]="invalid('status')">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  @if (err('status', 'Status'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>
              </div>

              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <a routerLink="/students" class="btn btn-soft">Cancel</a>
                <button type="submit" class="btn btn-brand" [disabled]="form.invalid || saving()">
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  }
                  {{ isEditMode() ? 'Update Student' : 'Save Student' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <aside class="guide-panel">
          <h2 class="h6 fw-bold mb-2">Registration Notes</h2>
          <ul class="small text-muted ps-3 mb-0 d-flex flex-column gap-2">
            <li><strong>Student Code</strong> and <strong>Email</strong> are unique master identifiers.</li>
            <li>Only <strong>Active</strong> students can be enrolled into scheduled or running cohorts.</li>
          </ul>
        </aside>
      </div>
    }
  `,
})
export class StudentForm implements OnInit {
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
