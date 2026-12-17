import { Component, effect, HostListener, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { parseApiError } from '../../../core/models/api-error.model';
import { Enrolment, EnrolmentStatus } from '../../../core/models/enrolment.model';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { getControlError, isInvalid } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-attendance-editor',
  standalone: true,
  imports: [ReactiveFormsModule, AlertBannerComponent],
  templateUrl: './attendance-editor.component.html',
  styleUrl: './attendance-editor.component.css',
})
export class AttendanceEditorComponent {
  private readonly fb = inject(FormBuilder);
  private readonly enrolmentService = inject(EnrolmentService);

  readonly enrolment = input<Enrolment | null>(null);
  readonly saved = output<Enrolment>();
  readonly closed = output<void>();

  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly form = this.fb.nonNullable.group({
    status: ['Enrolled' as EnrolmentStatus, [Validators.required]],
    attendancePercentage: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    remarks: [''],
  });

  constructor() {
    effect(() => {
      const current = this.enrolment();
      this.errorMessage.set(null);
      this.serverFieldErrors.set({});
      if (current) {
        this.form.reset({
          status: current.status,
          attendancePercentage: current.attendancePercentage,
          remarks: current.remarks ?? '',
        });
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.enrolment() && !this.saving()) {
      this.closed.emit();
    }
  }

  closeIfNotBusy(): void {
    if (!this.saving()) {
      this.closed.emit();
    }
  }

  onSliderInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    this.form.patchValue({ attendancePercentage: val });
    this.form.controls.attendancePercentage.markAsDirty();
  }

  invalid(field: string): boolean {
    return isInvalid(this.form, field) || !!this.serverFieldErrors()[field];
  }

  err(field: string, label: string): string | null {
    return getControlError(this.form, field, label, this.serverFieldErrors());
  }

  submit(row: Enrolment): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving.set(true);
    this.errorMessage.set(null);
    this.serverFieldErrors.set({});
    const raw = this.form.getRawValue();

    this.enrolmentService
      .update(row.enrolmentId, {
        status: raw.status,
        attendancePercentage: Number(raw.attendancePercentage),
        remarks: raw.remarks.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.saved.emit(updated);
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Failed to update enrolment.');
          this.errorMessage.set(parsed.message);
          this.serverFieldErrors.set(parsed.fieldErrors);
          this.saving.set(false);
        },
      });
  }
}
