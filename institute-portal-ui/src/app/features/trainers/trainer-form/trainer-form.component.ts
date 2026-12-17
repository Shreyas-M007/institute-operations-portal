import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { TrainerService } from '../../../core/services/trainer.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import {
  PHONE_PATTERN,
  getControlError,
  getInitials,
  isInvalid,
} from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-trainer-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AlertBannerComponent,
    LoadingSpinnerComponent,
    StatusBadgeComponent,
  ],
  templateUrl: './trainer-form.component.html',
  styleUrl: './trainer-form.component.css',
})
export class TrainerFormComponent implements OnInit {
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

  initials(name: string): string {
    return getInitials(name || 'TR');
  }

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
