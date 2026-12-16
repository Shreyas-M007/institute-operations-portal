import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { TrainerService } from '../../../core/services/trainer.service';
import { PHONE_PATTERN, getControlError, isInvalid } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-trainer-form',
  standalone: false,
  templateUrl: './trainer-form.component.html',
  styleUrls: ['./trainer-form.component.css'],
})
export class TrainerFormComponent implements OnInit {
  trainerId: number | null = null;
  isEditMode = false;
  loading = false;
  saving = false;
  errorMessage: string | null = null;
  serverFieldErrors: Record<string, string> = {};

  form = this.fb.nonNullable.group({
    trainerCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    expertise: ['', [Validators.required, Validators.maxLength(150)]],
    active: [true],
  });

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private trainerService: TrainerService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.trainerId = id;
      this.isEditMode = true;
      this.loading = true;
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
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Trainer not found.').message;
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
    const payload = this.form.getRawValue();

    const request$ = this.isEditMode
      ? this.trainerService.update(this.trainerId!, payload)
      : this.trainerService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/trainers', saved.trainerId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save trainer.');
        this.errorMessage = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      },
    });
  }
}
