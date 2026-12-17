import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Enrolment } from '../../../core/models/enrolment.model';
import { Student } from '../../../core/models/student.model';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { StudentService } from '../../../core/services/student.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getInitials } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './student-detail.component.html',
  styleUrl: './student-detail.component.css',
})
export class StudentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly studentService = inject(StudentService);
  private readonly enrolmentService = inject(EnrolmentService);

  readonly student = signal<Student | null>(null);
  readonly enrolments = signal<Enrolment[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly deleting = signal(false);

  initials(name: string): string {
    return getInitials(name);
  }

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading.set(true);
    this.studentService.getById(id).subscribe({
      next: (s) => {
        this.student.set(s);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load student.').message);
        this.loading.set(false);
      },
    });
    this.enrolmentService.getAll({ studentId: id }).subscribe({
      next: (rows) => this.enrolments.set(rows),
    });
  }

  toggleStatus(s: Student): void {
    this.studentService
      .update(s.studentId, {
        studentCode: s.studentCode,
        fullName: s.fullName,
        email: s.email,
        phone: s.phone,
        qualification: s.qualification,
        registrationDate: s.registrationDate,
        status: s.status === 'Active' ? 'Inactive' : 'Active',
      })
      .subscribe({
        next: (updated) => this.student.set(updated),
        error: (err) => this.errorMessage.set(parseApiError(err, 'Unable to update student status.').message),
      });
  }

  deleteStudent(id: number): void {
    this.deleting.set(true);
    this.studentService.delete(id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.router.navigate(['/students']);
      },
      error: (err) => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.errorMessage.set(parseApiError(err, 'Cannot delete student.').message);
      },
    });
  }
}
