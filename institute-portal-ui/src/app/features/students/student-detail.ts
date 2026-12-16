import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Enrolment } from '../../core/models/enrolment.model';
import { Student } from '../../core/models/student.model';
import { EnrolmentService } from '../../core/services/enrolment.service';
import { StudentService } from '../../core/services/student.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-student-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadge, AlertBanner, ConfirmDialog, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/students">Students</a>
      <span aria-hidden="true">/</span>
      <span>{{ student()?.studentCode ?? 'Record' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ student()?.fullName ?? 'Student Record' }}</h1>
        <p class="page-subtitle">Student profile, enrolment history, and attendance performance.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/students" class="btn btn-soft">All Students</a>
        @if (student(); as s) {
          <a [routerLink]="['/students', s.studentId, 'edit']" class="btn btn-soft">
            <i class="bi bi-pencil" aria-hidden="true"></i> Edit
          </a>
          <a [routerLink]="['/enrolments/new']" [queryParams]="{ studentId: s.studentId }" class="btn btn-brand">
            <i class="bi bi-person-plus" aria-hidden="true"></i> Enrol in Batch
          </a>
        }
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading student..." /></div>
    } @else if (student(); as s) {
      <div class="surface-card mb-4">
        <div class="surface-card-header">
          <div class="d-flex align-items-center gap-2">
            <span class="mono-code">{{ s.studentCode }}</span>
            <app-status-badge [status]="s.status" />
          </div>
          <div class="row-action-group">
            <button type="button" class="btn btn-sm btn-soft" (click)="toggleStatus(s)">
              {{ s.status === 'Active' ? 'Set Inactive' : 'Set Active' }}
            </button>
            <button
              type="button"
              class="icon-action-btn danger"
              title="Delete student"
              aria-label="Delete student"
              (click)="confirmOpen.set(true)"
            >
              <i class="bi bi-trash" aria-hidden="true"></i>
            </button>
          </div>
        </div>
        <div class="surface-card-body">
          <div class="detail-grid">
            <div>
              <div class="detail-item-label">Email</div>
              <div class="detail-item-value">{{ s.email }}</div>
            </div>
            <div>
              <div class="detail-item-label">Phone</div>
              <div class="detail-item-value tabular-nums">{{ s.phone }}</div>
            </div>
            <div>
              <div class="detail-item-label">Qualification</div>
              <div class="detail-item-value">{{ s.qualification }}</div>
            </div>
            <div>
              <div class="detail-item-label">Registration Date</div>
              <div class="detail-item-value tabular-nums">{{ s.registrationDate }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <div class="surface-card-header">
          <h2 class="h6 fw-bold mb-0">Batch Enrolments &amp; Attendance</h2>
        </div>
        @if (enrolments().length === 0) {
          <div class="p-4 text-center text-muted">This student has not been enrolled in any batch yet.</div>
        } @else {
          <div class="table-responsive">
            <table class="table portal-table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Course</th>
                  <th>Enrolment Date</th>
                  <th>Attendance</th>
                  <th>Status</th>
                  <th>Remarks</th>
                  <th class="text-end">Roster</th>
                </tr>
              </thead>
              <tbody>
                @for (e of enrolments(); track e.enrolmentId) {
                  <tr>
                    <td><span class="mono-code">{{ e.batchCode }}</span></td>
                    <td class="fw-medium">{{ e.courseTitle }}</td>
                    <td class="tabular-nums small text-muted">{{ e.enrolmentDate }}</td>
                    <td style="min-width: 140px;">
                      <div class="tabular-nums fw-semibold small mb-1">{{ e.attendancePercentage | number: '1.2-2' }}%</div>
                      <div class="meter-track">
                        <div
                          class="meter-fill"
                          [class.warn]="e.attendancePercentage < 75 && e.attendancePercentage >= 50"
                          [class.full]="e.attendancePercentage < 50"
                          [style.width.%]="e.attendancePercentage"
                        ></div>
                      </div>
                    </td>
                    <td><app-status-badge [status]="e.status" /></td>
                    <td class="small text-muted">{{ e.remarks || '—' }}</td>
                    <td class="text-end">
                      <a [routerLink]="['/batches', e.batchId, 'roster']" class="btn btn-sm btn-soft">
                        Open Roster
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <app-confirm-dialog
        [open]="confirmOpen()"
        title="Delete Student"
        [message]="'Delete ' + s.fullName + '? Students with existing enrolment history cannot be hard-deleted.'"
        confirmLabel="Delete"
        [busy]="deleting()"
        (confirmed)="deleteStudent(s.studentId)"
        (cancelled)="confirmOpen.set(false)"
      />
    }
  `,
})
export class StudentDetail implements OnInit {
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
