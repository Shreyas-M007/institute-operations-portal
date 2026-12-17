import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Course } from '../../../core/models/course.model';
import { BatchService } from '../../../core/services/batch.service';
import { CourseService } from '../../../core/services/course.service';
import { AlertBannerComponent } from '../../../shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { LoadingSpinnerComponent } from '../../../shared/components/loading-spinner/loading-spinner.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './course-detail.component.html',
  styleUrl: './course-detail.component.css',
})
export class CourseDetailComponent implements OnInit {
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
