import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Course } from '../../core/models/course.model';
import { CourseService } from '../../core/services/course.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { DataTable } from '../../shared/components/data-table/data-table';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-course-list',
  standalone: true,
  imports: [
    CommonModule,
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
        <h1 class="page-title">Course Catalogue</h1>
        <p class="page-subtitle">Manage curriculum offerings, instructional hours, fees, and availability.</p>
      </div>
      <a routerLink="/courses/new" class="btn btn-brand">
        <i class="bi bi-plus-lg" aria-hidden="true"></i> New Course
      </a>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />
    <app-alert-banner type="success" [message]="successMessage()" (dismissed)="successMessage.set(null)" />

    <app-data-table
      [search]="search()"
      searchPlaceholder="Search by code, title, or category..."
      [empty]="courses().length === 0"
      [loading]="loading()"
      emptyTitle="No courses found"
      emptyMessage="Create a course or adjust your filter criteria."
      (searchChange)="onSearchChange($event)"
    >
      <div table-filters class="filter-tabs" role="tablist" aria-label="Filter courses by status">
        <button type="button" class="filter-tab-btn" [class.active]="activeFilter() === 'all'" (click)="onFilterChange('all')">All</button>
        <button type="button" class="filter-tab-btn" [class.active]="activeFilter() === 'true'" (click)="onFilterChange('true')">Active</button>
        <button type="button" class="filter-tab-btn" [class.active]="activeFilter() === 'false'" (click)="onFilterChange('false')">Inactive</button>
      </div>

      <a empty-action routerLink="/courses/new" class="btn btn-sm btn-brand">Add Course</a>

      @if (loading()) {
        <app-loading-spinner label="Loading courses..." />
      } @else {
        <table class="table portal-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Title &amp; Category</th>
              <th class="text-end">Duration</th>
              <th class="text-end">Fee</th>
              <th class="text-center">Batches</th>
              <th>Status</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (course of courses(); track course.courseId) {
              <tr>
                <td><span class="mono-code">{{ course.courseCode }}</span></td>
                <td>
                  <a [routerLink]="['/courses', course.courseId]" class="row-title-link d-block">
                    {{ course.title }}
                  </a>
                  <small class="text-muted">{{ course.category }}</small>
                </td>
                <td class="text-end tabular-nums">{{ course.durationHours }} hrs</td>
                <td class="text-end tabular-nums fw-medium">{{ course.fee | number: '1.2-2' }}</td>
                <td class="text-center tabular-nums">{{ course.batchCount }}</td>
                <td><app-status-badge [status]="course.active" /></td>
                <td class="text-end text-nowrap">
                  <div class="row-action-group">
                    <a
                      [routerLink]="['/courses', course.courseId]"
                      class="icon-action-btn"
                      title="View details"
                      aria-label="View course details"
                    >
                      <i class="bi bi-eye" aria-hidden="true"></i>
                    </a>
                    <a
                      [routerLink]="['/courses', course.courseId, 'edit']"
                      class="icon-action-btn"
                      title="Edit course"
                      aria-label="Edit course"
                    >
                      <i class="bi bi-pencil" aria-hidden="true"></i>
                    </a>
                    <button
                      type="button"
                      class="icon-action-btn warn"
                      [title]="course.active ? 'Deactivate course' : 'Activate course'"
                      [attr.aria-label]="course.active ? 'Deactivate course' : 'Activate course'"
                      (click)="toggleActive(course)"
                    >
                      <i [class]="course.active ? 'bi bi-pause-circle' : 'bi bi-play-circle'" aria-hidden="true"></i>
                    </button>
                    <button
                      type="button"
                      class="icon-action-btn danger"
                      title="Delete course"
                      aria-label="Delete course"
                      (click)="promptDelete(course)"
                    >
                      <i class="bi bi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </app-data-table>

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Course"
      [message]="'Delete course ' + (deleteTarget()?.courseCode ?? '') + '? Courses referenced by batches cannot be hard-deleted and should be deactivated instead.'"
      confirmLabel="Delete Course"
      [busy]="deleting()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null)"
    />
  `,
})
export class CourseList implements OnInit {
  private readonly courseService = inject(CourseService);

  readonly courses = signal<Course[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Course | null>(null);
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadCourses();
  }

  onSearchChange(val: string): void {
    this.search.set(val);
    this.loadCourses();
  }

  onFilterChange(val: 'all' | 'true' | 'false'): void {
    this.activeFilter.set(val);
    this.loadCourses();
  }

  loadCourses(): void {
    this.loading.set(true);
    const activeParam = this.activeFilter() === 'all' ? null : this.activeFilter() === 'true';
    this.courseService.getAll(this.search(), activeParam).subscribe({
      next: (data) => {
        this.courses.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load courses.').message);
        this.loading.set(false);
      },
    });
  }

  toggleActive(course: Course): void {
    this.errorMessage.set(null);
    this.courseService
      .update(course.courseId, {
        courseCode: course.courseCode,
        title: course.title,
        category: course.category,
        durationHours: course.durationHours,
        fee: course.fee,
        description: course.description,
        active: !course.active,
      })
      .subscribe({
        next: (updated) => {
          this.successMessage.set(
            `Course ${updated.courseCode} marked as ${updated.active ? 'Active' : 'Inactive'}.`
          );
          this.loadCourses();
        },
        error: (err) => {
          this.errorMessage.set(parseApiError(err, 'Unable to update course status.').message);
        },
      });
  }

  promptDelete(course: Course): void {
    this.errorMessage.set(null);
    this.deleteTarget.set(course);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.courseService.delete(target.courseId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`Course ${target.courseCode} deleted.`);
        this.loadCourses();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.errorMessage.set(parseApiError(err, 'Cannot delete course.').message);
      },
    });
  }
}
