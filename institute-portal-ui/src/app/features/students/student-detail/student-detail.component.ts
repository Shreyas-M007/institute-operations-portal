import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Enrolment } from '../../../core/models/enrolment.model';
import { Student } from '../../../core/models/student.model';
import { EnrolmentService } from '../../../core/services/enrolment.service';
import { StudentService } from '../../../core/services/student.service';

@Component({
  selector: 'app-student-detail',
  standalone: false,
  templateUrl: './student-detail.component.html',
  styleUrls: ['./student-detail.component.css'],
})
export class StudentDetailComponent implements OnInit {
  student: Student | null = null;
  enrolments: Enrolment[] = [];
  loading = true;
  errorMessage: string | null = null;
  confirmOpen = false;
  deleting = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private studentService: StudentService,
    private enrolmentService: EnrolmentService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading = true;
    this.studentService.getById(id).subscribe({
      next: (s) => {
        this.student = s;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load student.').message;
        this.loading = false;
      },
    });
    this.enrolmentService.getAll({ studentId: id }).subscribe({
      next: (rows) => {
        this.enrolments = rows;
      },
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
        next: (updated) => {
          this.student = updated;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Unable to update student status.').message;
        },
      });
  }

  deleteStudent(id: number): void {
    this.deleting = true;
    this.studentService.delete(id).subscribe({
      next: () => {
        this.deleting = false;
        this.confirmOpen = false;
        this.router.navigate(['/students']);
      },
      error: (err) => {
        this.deleting = false;
        this.confirmOpen = false;
        this.errorMessage = parseApiError(err, 'Cannot delete student.').message;
      },
    });
  }
}
