import { Component, OnInit } from '@angular/core';
import { parseApiError } from '../../../core/models/api-error.model';
import { Student } from '../../../core/models/student.model';
import { StudentService } from '../../../core/services/student.service';

@Component({
  selector: 'app-student-list',
  standalone: false,
  templateUrl: './student-list.component.html',
  styleUrls: ['./student-list.component.css'],
})
export class StudentListComponent implements OnInit {
  students: Student[] = [];
  loading = true;
  search = '';
  statusFilter = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;
  deleteTarget: Student | null = null;
  deleting = false;

  constructor(private studentService: StudentService) {}

  ngOnInit(): void {
    this.loadStudents();
  }

  onSearchChange(val: string): void {
    this.search = val;
    this.loadStudents();
  }

  onStatusChange(val: string): void {
    this.statusFilter = val;
    this.loadStudents();
  }

  loadStudents(): void {
    this.loading = true;
    this.studentService.getAll(this.search, this.statusFilter).subscribe({
      next: (data) => {
        this.students = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load students.').message;
        this.loading = false;
      },
    });
  }

  promptDelete(student: Student): void {
    this.errorMessage = null;
    this.deleteTarget = student;
  }

  confirmDelete(): void {
    const target = this.deleteTarget;
    if (!target) return;
    this.deleting = true;
    this.studentService.delete(target.studentId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.successMessage = `Student ${target.studentCode} deleted.`;
        this.loadStudents();
      },
      error: (err) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.errorMessage = parseApiError(err, 'Cannot delete student.').message;
      },
    });
  }
}
