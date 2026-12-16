import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { TrainerService } from '../../core/services/trainer.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { PHONE_PATTERN, getControlError, isInvalid } from '../../shared/utils/form-helpers';

@Component({
  selector: 'app-trainer-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBanner, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/trainers">Trainers</a>
      <span aria-hidden="true">/</span>
      <span>{{ isEditMode() ? 'Edit Trainer' : 'New Trainer' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ isEditMode() ? 'Edit Trainer' : 'Add New Trainer' }}</h1>
        <p class="page-subtitle">Maintain faculty identity, contact info, and domain expertise.</p>
      </div>
      <a routerLink="/trainers" class="btn btn-soft">All Trainers</a>
    </div>

    <app-alert-banner
      type="error"
      [message]="errorMessage()"
      [fieldErrors]="serverFieldErrors()"
      (dismissed)="errorMessage.set(null)"
    />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading trainer..." /></div>
    } @else {
      <div class="form-layout">
        <div class="surface-card">
          <div class="surface-card-body">
            <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
              <div class="row g-3">
                <div class="col-md-4">
                  <label for="trainerCode" class="field-label">Trainer Code <span class="required-mark">*</span></label>
                  <input
                    id="trainerCode"
                    type="text"
                    class="form-control"
                    formControlName="trainerCode"
                    placeholder="e.g. TRN-005"
                    [class.is-invalid]="invalid('trainerCode')"
                  />
                  @if (err('trainerCode', 'Trainer code'); as msg) {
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
                    placeholder="e.g. Dr. Arvind Kulkarni"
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
                    placeholder="trainer@institute.example"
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
                    placeholder="e.g. +919845011223"
                    [class.is-invalid]="invalid('phone')"
                  />
                  @if (err('phone', 'Phone'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-12">
                  <label for="expertise" class="field-label">Expertise <span class="required-mark">*</span></label>
                  <input
                    id="expertise"
                    type="text"
                    class="form-control"
                    formControlName="expertise"
                    placeholder="e.g. Java, Spring Boot, MySQL"
                    [class.is-invalid]="invalid('expertise')"
                  />
                  @if (err('expertise', 'Expertise'); as msg) {
                    <span class="field-error">{{ msg }}</span>
                  }
                </div>

                <div class="col-12">
                  <div class="form-check form-switch">
                    <input id="active" type="checkbox" class="form-check-input" formControlName="active" />
                    <label for="active" class="form-check-label fw-medium">Trainer is active and available for batch allocation</label>
                  </div>
                </div>
              </div>

              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <a routerLink="/trainers" class="btn btn-soft">Cancel</a>
                <button type="submit" class="btn btn-brand" [disabled]="form.invalid || saving()">
                  @if (saving()) {
                    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  }
                  {{ isEditMode() ? 'Update Trainer' : 'Save Trainer' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <aside class="guide-panel">
          <h2 class="h6 fw-bold mb-2">Trainer Master Rules</h2>
          <ul class="small text-muted ps-3 mb-0 d-flex flex-column gap-2">
            <li>Both <strong>Trainer Code</strong> and <strong>Email</strong> must be unique.</li>
            <li>Phone numbers accept 10–15 digits with optional leading <code>+</code>.</li>
            <li>Trainers linked to existing cohorts cannot be hard-deleted; mark inactive instead.</li>
          </ul>
        </aside>
      </div>
    }
  `,
})
export class TrainerForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly trainerService = inject(TrainerService);

  readonly trainerId = signal<number | null>(null);
  readonly isEditMode = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly form = this.fb.nonNullable.group({
    trainerCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    expertise: ['', [Validators.required, Validators.maxLength(150)]],
    active: [true],
  });

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.trainerId.set(id);
      this.isEditMode.set(true);
      this.loading.set(true);
      this.trainerService.getById(id).subscribe({
        next: (t) => {
          this.form.patchValue({
            trainerCode: t.trainerCode,
            fullName: t.fullName,
            email: t.email,
            phone: t.phone,
            expertise: t.expertise,
            active: t.active,
          });
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Trainer not found.').message);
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
      ? this.trainerService.update(this.trainerId()!, payload)
      : this.trainerService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.router.navigate(['/trainers', saved.trainerId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save trainer.');
        this.errorMessage.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }
}
