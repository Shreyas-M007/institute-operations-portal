import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { Batch } from '../../core/models/batch.model';
import { Course } from '../../core/models/course.model';
import { BatchService } from '../../core/services/batch.service';
import { CourseService } from '../../core/services/course.service';
import { AlertBanner } from '../../shared/components/alert-banner/alert-banner';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { LoadingSpinner } from '../../shared/components/loading-spinner/loading-spinner';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, StatusBadge, AlertBanner, ConfirmDialog, LoadingSpinner],
  template: `
    <div class="page-breadcrumb">
      <a routerLink="/courses">Courses</a>
      <span aria-hidden="true">/</span>
      <span>{{ course()?.courseCode ?? 'Details' }}</span>
    </div>

    <div class="page-header">
      <div>
        <h1 class="page-title">{{ course()?.title ?? 'Course Details' }}</h1>
        <p class="page-subtitle">Curriculum specifications and associated training cohorts.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <a routerLink="/courses" class="btn btn-soft">All Courses</a>
        @if (course(); as c) {
          <a [routerLink]="['/courses', c.courseId, 'edit']" class="btn btn-soft">
            <i class="bi bi-pencil" aria-hidden="true"></i> Edit
          </a>
          <a [routerLink]="['/batches/new']" [queryParams]="{ courseId: c.courseId }" class="btn btn-brand">
            <i class="bi bi-calendar-plus" aria-hidden="true"></i> Schedule Batch
          </a>
        }
      </div>
    </div>

    <app-alert-banner type="error" [message]="errorMessage()" (dismissed)="errorMessage.set(null)" />

    @if (loading()) {
      <div class="surface-card"><app-loading-spinner label="Loading course..." /></div>
    } @else if (course(); as c) {
      <div class="surface-card mb-4">
        <div class="surface-card-header">
          <div class="d-flex align-items-center gap-2">
            <span class="mono-code">{{ c.courseCode }}</span>
            <app-status-badge [status]="c.active" />
          </div>
          <div class="row-action-group">
            <button type="button" class="btn btn-sm btn-soft" (click)="toggleActive(c)">
              <i [class]="c.active ? 'bi bi-pause-circle' : 'bi bi-play-circle'" aria-hidden="true"></i>
              {{ c.active ? 'Deactivate' : 'Activate' }}
            </button>
            <button
              type="button"
              class="icon-action-btn danger"
              title="Delete course"
              aria-label="Delete course"
              (click)="confirmOpen.set(true)"
            >
              <i class="bi bi-trash" aria-hidden="true"></i>
            </button>
          </div>
        </div>
        <div class="surface-card-body">
          <div class="detail-grid">
            <div>
              <div class="detail-item-label">Category</div>
              <div class="detail-item-value">{{ c.category }}</div>
            </div>
            <div>
              <div class="detail-item-label">Duration</div>
              <div class="detail-item-value tabular-nums">{{ c.durationHours }} Hours</div>
            </div>
            <div>
              <div class="detail-item-label">Course Fee</div>
              <div class="detail-item-value tabular-nums">{{ c.fee | number: '1.2-2' }}</div>
            </div>
            <div>
              <div class="detail-item-label">Scheduled Batches</div>
              <div class="detail-item-value tabular-nums">{{ batches().length }}</div>
            </div>
          </div>
          <div class="mt-3 pt-3 border-top">
            <div class="detail-item-label">Description</div>
            <p class="mb-0 text-secondary">{{ c.description || 'No description recorded.' }}</p>
          </div>
        </div>
      </div>

      <div class="surface-card">
        <div class="surface-card-header">
          <h2 class="h6 fw-bold mb-0">Batches for This Course</h2>
        </div>
        @if (batches().length === 0) {
          <div class="p-4 text-center text-muted">No batches have been scheduled for this course yet.</div>
        } @else {
          <div class="table-responsive">
            <table class="table portal-table">
              <thead>
                <tr>
                  <th>Batch Code</th>
                  <th>Trainer</th>
                  <th>Dates</th>
                  <th>Mode</th>
                  <th>Seats</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (b of batches(); track b.batchId) {
                  <tr>
                    <td><span class="mono-code">{{ b.batchCode }}</span></td>
                    <td>{{ b.trainerName }}</td>
                    <td class="small tabular-nums text-muted">{{ b.startDate }} &rarr; {{ b.endDate }}</td>
                    <td><app-status-badge [status]="b.mode" /></td>
                    <td class="tabular-nums fw-medium">{{ b.enrolledCount }}/{{ b.capacity }}</td>
                    <td><app-status-badge [status]="b.status" /></td>
                    <td class="text-end">
                      <div class="row-action-group">
                        <a [routerLink]="['/batches', b.batchId, 'roster']" class="btn btn-sm btn-soft">Roster</a>
                        <a [routerLink]="['/batches', b.batchId]" class="icon-action-btn" title="View batch" aria-label="View batch">
                          <i class="bi bi-arrow-right" aria-hidden="true"></i>
                        </a>
                      </div>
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
        title="Delete Course"
        [message]="'Delete ' + c.courseCode + '? Hard delete is blocked if batches depend on this course.'"
        confirmLabel="Delete"
        [busy]="deleting()"
        (confirmed)="deleteCourse(c.courseId)"
        (cancelled)="confirmOpen.set(false)"
      />
    }
  `,
})
export class CourseDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseService = inject(CourseService);
  private readonly batchService = inject(BatchService);

  readonly course = signal<Course | null>(null);
  readonly batches = signal<Batch[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly confirmOpen = signal(false);
  readonly deleting = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData(id);
  }

  loadData(id: number): void {
    this.loading.set(true);
    this.courseService.getById(id).subscribe({
      next: (course) => {
        this.course.set(course);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(parseApiError(err, 'Failed to load course.').message);
        this.loading.set(false);
      },
    });
    this.batchService.getAll({ courseId: id }).subscribe({
      next: (data) => this.batches.set(data),
    });
  }

  toggleActive(c: Course): void {
    this.courseService
      .update(c.courseId, {
        courseCode: c.courseCode,
        title: c.title,
        category: c.category,
        durationHours: c.durationHours,
        fee: c.fee,
        description: c.description,
        active: !c.active,
      })
      .subscribe({
        next: (updated) => this.course.set(updated),
        error: (err) => this.errorMessage.set(parseApiError(err, 'Failed to update status.').message),
      });
  }

  deleteCourse(id: number): void {
    this.deleting.set(true);
    this.courseService.delete(id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.router.navigate(['/courses']);
      },
      error: (err) => {
        this.deleting.set(false);
        this.confirmOpen.set(false);
        this.errorMessage.set(parseApiError(err, 'Cannot delete course.').message);
      },
    });
  }
}
