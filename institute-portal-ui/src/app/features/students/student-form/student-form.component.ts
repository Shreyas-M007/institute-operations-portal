import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { StudentStatus } from '../../../core/models/student.model';
import { StudentService } from '../../../core/services/student.service';
import {
  PHONE_PATTERN,
  getControlError,
  isInvalid,
  todayIsoDate,
} from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-student-form',
  standalone: false,
  templateUrl: './student-form.component.html',
  styleUrls: ['./student-form.component.css'],
})
export class StudentFormComponent implements OnInit {
  studentId: number | null = null;
  isEditMode = false;
  loading = false;
  saving = false;
  errorMessage: string | null = null;
  serverFieldErrors: Record<string, string> = {};

  form = this.fb.nonNullable.group({
    studentCode: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(20)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
    qualification: ['', [Validators.required, Validators.maxLength(100)]],
    registrationDate: [todayIsoDate(), [Validators.required]],
    status: ['Active' as StudentStatus, [Validators.required]],
  });

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private studentService: StudentService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const id = Number(idParam);
      this.studentId = id;
      this.isEditMode = true;
      this.loading = true;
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
          this.loading = false;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Student not found.').message;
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
      ? this.studentService.update(this.studentId!, payload)
      : this.studentService.create(payload);

    request$.subscribe({
      next: (saved) => {
        this.saving = false;
        this.router.navigate(['/students', saved.studentId]);
      },
      error: (err) => {
        const parsed = parseApiError(err, 'Failed to save student.');
        this.errorMessage = parsed.message;
        this.serverFieldErrors = parsed.fieldErrors;
        this.saving = false;
      },
    });
  }
}
