import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Student } from '../../../core/models/student.model';
import { StudentService } from '../../../core/services/student.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { getInitials } from '../../../shared/utils/form-helpers';

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DataTableComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './student-list.component.html',
  styleUrl: './student-list.component.css',
})
export class StudentListComponent implements OnInit {
  private readonly studentService = inject(StudentService);

  readonly students = signal<Student[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly statusFilter = signal('');
  readonly viewMode = signal<'table' | 'grid'>('table');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Student | null>(null);
  readonly deleting = signal(false);

  readonly stats = computed(() => {
    const list = this.students();
    return {
      total: list.length,
      active: list.filter((s) => s.status === 'Active').length,
      enrolments: list.reduce((sum, s) => sum + s.enrolmentCount, 0),
    };
  });

  initials(name: string): string {
    return getInitials(name);
  }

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
