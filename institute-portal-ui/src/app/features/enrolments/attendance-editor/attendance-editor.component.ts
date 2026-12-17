import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { parseApiError } from '../../../core/models/api-error.model';
import { Enrolment, EnrolmentStatus } from '../../../core/models/enrolment.model';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { getControlError, isInvalid } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-attendance-editor',
  standalone: false,
  templateUrl: './attendance-editor.component.html',
  styleUrls: ['./attendance-editor.component.css'],
})
export class AttendanceEditorComponent implements OnChanges {
  @Input() enrolment: Enrolment | null = null;
  @Output() saved = new EventEmitter<Enrolment>();
  @Output() closed = new EventEmitter<void>();

  saving = false;
  errorMessage: string | null = null;
  serverFieldErrors: Record<string, string> = {};

  form = this.fb.nonNullable.group({
    status: ['Enrolled' as EnrolmentStatus, [Validators.required]],
    attendancePercentage: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    remarks: [''],
  });

  constructor(
    private fb: FormBuilder,
    private enrolmentService: EnrolmentService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['enrolment']) {
      this.errorMessage = null;
      this.serverFieldErrors = {};
      if (this.enrolment) {
        this.form.reset({
          status: this.enrolment.status,
          attendancePercentage: this.enrolment.attendancePercentage,
          remarks: this.enrolment.remarks ?? '',
        });
      }
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.enrolment && !this.saving) {
      this.closed.emit();
    }
  }

  closeIfNotBusy(): void {
    if (!this.saving) {
      this.closed.emit();
    }
  }

  invalid(field: string): boolean {
    return isInvalid(this.form, field) || !!this.serverFieldErrors[field];
  }

  err(field: string, label: string): string | null {
    return getControlError(this.form, field, label, this.serverFieldErrors);
  }

  submit(row: Enrolment): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    this.saving = true;
    this.errorMessage = null;
    this.serverFieldErrors = {};
    const raw = this.form.getRawValue();

    this.enrolmentService
      .update(row.enrolmentId, {
        status: raw.status,
        attendancePercentage: Number(raw.attendancePercentage),
        remarks: raw.remarks.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving = false;
          this.saved.emit(updated);
        },
        error: (err) => {
          const parsed = parseApiError(err, 'Failed to update enrolment.');
          this.errorMessage = parsed.message;
          this.serverFieldErrors = parsed.fieldErrors;
          this.saving = false;
        },
      });
  }
}
