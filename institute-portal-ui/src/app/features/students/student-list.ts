import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Student } from '../../core/models/student.model';
import { StudentService } from '../../core/services/student.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { DataTable } from '../../shared/components/data-table/data-table';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DataTable,
    StatusBadge,
    AlertBanner,
    ConfirmDialog,
    LoadingSpinner,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Student Registry</h1>
        <p class="page-subtitle">Maintain student master records, qualifications, and active status.</p>
      </div>
      <a routerLink="/students/new" class="btn btn-brand">+ Register Student</a>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    <app-data-table
      [search]="search()"
      searchPlaceholder="Search by name, student code, or email..."
      [empty]="students().length === 0"
      [loading]="loading()"
      emptyTitle="No students found"
      emptyMessage="Register a student or adjust your search query."
      (searchChange)="onSearchChange($event)"
    >
      <div table-filters>
        <label for="student-status-filter" class="visually-hidden">Filter by status</label>
        <select
          id="student-status-filter"
          class="form-select form-select-sm"
          [ngModel]="statusFilter()"
          (ngModelChange)="onStatusChange($event)"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <a empty-action routerLink="/students/new" class="btn btn-sm btn-brand">Register Student</a>

      @if (loading()) {
        <app-loading-spinner label="Loading students..." />
      } @else {
        <table class="table portal-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name &amp; Contact</th>
              <th>Qualification</th>
              <th>Registered</th>
              <th class="text-center">Enrolments</th>
              <th>Status</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (student of students(); track student.studentId) {
              <tr>
                <td><span class="mono-code">{{ student.studentCode }}</span></td>
                <td>
                  <a [routerLink]="['/students', student.studentId]" class="fw-semibold text-decoration-none text-dark">
                    {{ student.fullName }}
                  </a>
                  <div class="small text-muted">{{ student.email }} · {{ student.phone }}</div>
                </td>
                <td>{{ student.qualification }}</td>
                <td class="tabular-nums small">{{ student.registrationDate }}</td>
                <td class="text-center tabular-nums">{{ student.enrolmentCount }}</td>
                <td><app-status-badge [status]="student.status" /></td>
                <td class="text-end text-nowrap">
                  <a [routerLink]="['/students', student.studentId]" class="btn btn-sm btn-outline-secondary me-1">View</a>
                  <a [routerLink]="['/students', student.studentId, 'edit']" class="btn btn-sm btn-outline-primary me-1">Edit</a>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    (click)="promptDelete(student)"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </app-data-table>

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Student"
      [message]="'Delete student ' + (deleteTarget()?.fullName ?? '') + '? Students with existing enrolments cannot be deleted and should be set to Inactive.'"
      confirmLabel="Delete Student"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `,
})
export class StudentList implements OnInit {
  private readonly studentService = inject(StudentService);

  readonly students = signal<Student[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Student | null>(null);
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadStudents();
  }

  onSearchChange(val: string): void {
    this.search.set(val);
    this.loadStudents();
  }

  onStatusChange(val: string): void {
    this.statusFilter.set(val);
    this.loadStudents();
  }

  loadStudents(): void {
    this.loading.set(true);
    this.studentService.getAll(this.search(), this.statusFilter()).subscribe({
      next: (data) => {
        this.students.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load students.').message);
        this.loading.set(false);
      },
    });
  }

  promptDelete(student: Student): void {
    this.errorMessage.set(null);
    this.deleteTarget.set(student);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.studentService.delete(target.studentId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`Student ${target.studentCode} deleted.`);
        this.loadStudents();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Cannot delete student.').message);
      },
    });
  }
}
