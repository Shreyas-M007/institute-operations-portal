import { Component, effect, HostListener, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { parseApiError } from '../../core/models/api-error.model';
import { Enrolment, EnrolmentStatus } from '../../core/models/enrolment.model';
import { EnrolmentService } from '../../core/services/enrolment.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { getControlError, isInvalid } from '../../shared/utils/form-helpers';

@Component({
  selector: 'app-attendance-editor',
  standalone: true,
  imports: [ReactiveFormsModule, AlertBanner],
  template: `
    @if (enrolment(); as row) {
      <div class="modal-backdrop-custom" (click)="closeIfNotBusy()">
        <div
          class="modal-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-modal-title"
          (click)="$event.stopPropagation()"
        >
          <div class="d-flex justify-content-between align-items-start mb-3">
            <div>
              <h2 id="attendance-modal-title" class="h5 fw-bold mb-1">Update Enrolment &amp; Attendance</h2>
              <div class="small text-muted">
                <span class="mono-code me-1">{{ row.studentCode }}</span> {{ row.studentName }} · {{ row.batchCode }}
              </div>
            </div>
            <button
              type="button"
              class="btn-close"
              aria-label="Close dialog"
              [disabled]="saving()"
              (click)="closed.emit()"
            ></button>
          </div>

          <app-alert-banner
            type="error"
            [message]="errorMessage()"
            [fieldErrors]="serverFieldErrors()"
            (dismissed)="errorMessage.set(null)"
          />

          <form [formGroup]="form" (ngSubmit)="submit(row)" novalidate>
            <div class="mb-3">
              <label for="att-status" class="field-label">Enrolment Status <span class="required-mark">*</span></label>
              <select
                id="att-status"
                class="form-select"
                formControlName="status"
                [class.is-invalid]="invalid('status')"
              >
                <option value="Enrolled">Enrolled</option>
                <option value="Waitlisted">Waitlisted</option>
                <option value="Completed">Completed</option>
                <option value="Withdrawn">Withdrawn</option>
              </select>
              @if (err('status', 'Status'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="mb-3">
              <label for="att-pct" class="field-label">Attendance Percentage (0–100) <span class="required-mark">*</span></label>
              <input
                id="att-pct"
                type="number"
                min="0"
                max="100"
                step="0.01"
                class="form-control"
                formControlName="attendancePercentage"
                [class.is-invalid]="invalid('attendancePercentage')"
              />
              @if (err('attendancePercentage', 'Attendance percentage'); as msg) {
                <span class="field-error">{{ msg }}</span>
              }
            </div>

            <div class="mb-3">
              <label for="att-remarks" class="field-label">Remarks</label>
              <textarea
                id="att-remarks"
                rows="3"
                maxlength="255"
                class="form-control"
                formControlName="remarks"
                placeholder="Attendance observations or status notes..."
              ></textarea>
            </div>

            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button
                type="button"
                class="btn btn-outline-secondary"
                [disabled]="saving()"
                (click)="closed.emit()"
              >
                Cancel
              </button>
              <button type="submit" class="btn btn-brand" [disabled]="form.invalid || saving()">
                @if (saving()) {
                  <span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                }
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-backdrop-custom {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        z-index: 1050;
      }
      .modal-panel {
        background: #ffffff;
        border: 1px solid var(--border-default);
        border-radius: 14px;
        box-shadow: var(--shadow-modal);
        width: 100%;
        max-width: 480px;
        padding: 1.35rem;
      }
    `,
  ],
})
export class AttendanceEditor {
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
