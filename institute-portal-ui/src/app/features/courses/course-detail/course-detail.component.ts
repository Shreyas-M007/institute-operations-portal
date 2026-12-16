import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Course } from '../../../core/models/course.model';
import { BatchService } from '../../../core/services/batch.service';
import { CourseService } from '../../../core/services/course.service';

@Component({
  selector: 'app-course-detail',
  standalone: false,
  templateUrl: './course-detail.component.html',
  styleUrls: ['./course-detail.component.css'],
})
export class CourseDetailComponent implements OnInit {
  course: Course | null = null;
  batches: Batch[] = [];
  loading = true;
  errorMessage: string | null = null;
  confirmOpen = false;
  deleting = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseService: CourseService,
    private batchService: BatchService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadData(id);
  }

  loadData(id: number): void {
    this.loading = true;
    this.courseService.getById(id).subscribe({
      next: (course) => {
        this.course = course;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load course.').message;
        this.loading = false;
      },
    });
    this.batchService.getAll({ courseId: id }).subscribe({
      next: (data) => {
        this.batches = data;
      },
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
        next: (updated) => {
          this.course = updated;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Failed to update status.').message;
        },
      });
  }

  deleteCourse(id: number): void {
    this.deleting = true;
    this.courseService.delete(id).subscribe({
      next: () => {
        this.deleting = false;
        this.confirmOpen = false;
        this.router.navigate(['/courses']);
      },
      error: (err) => {
        this.deleting = false;
        this.confirmOpen = false;
        this.errorMessage = parseApiError(err, 'Cannot delete course.').message;
      },
    });
  }
}
