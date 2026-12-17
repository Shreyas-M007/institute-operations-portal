import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Course } from '../../../core/models/course.model';
import { CourseService } from '../../../core/services/course.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-course-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DataTableComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './course-list.component.html',
  styleUrl: './course-list.component.css',
})
export class CourseListComponent implements OnInit {
  private readonly courseService = inject(CourseService);

  readonly courses = signal<Course[]>([]);
  readonly loading = signal(true);
  readonly search = signal('');
  readonly activeFilter = signal<'all' | 'true' | 'false'>('all');
  readonly categoryFilter = signal('');
  readonly viewMode = signal<'table' | 'grid'>('table');
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly deleteTarget = signal<Course | null>(null);
  readonly deleting = signal(false);

  readonly categories = computed(() =>
    Array.from(new Set(this.courses().map((c) => c.category))).sort((a, b) => a.localeCompare(b))
  );

  readonly filteredCourses = computed(() => {
    const cat = this.categoryFilter();
    const list = this.courses();
    if (!cat) return list;
    return list.filter((c) => c.category === cat);
  });

  readonly stats = computed(() => {
    const list = this.filteredCourses();
    return {
      total: list.length,
      active: list.filter((c) => c.active).length,
      batches: list.reduce((sum, c) => sum + c.batchCount, 0),
    };
  });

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
