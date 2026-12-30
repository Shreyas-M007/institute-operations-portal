import { Component, OnInit } from '@angular/core';
import { parseApiError } from '../../../core/models/api-error.model';
import { Course } from '../../../core/models/course.model';
import { CourseService, ExchangeRates } from '../../../core/services/course.service';

@Component({
  selector: 'app-course-list',
  standalone: false,
  templateUrl: './course-list.component.html',
  styleUrls: ['./course-list.component.css'],
})
export class CourseListComponent implements OnInit {
  courses: Course[] = [];
  loading = true;
  search = '';
  activeFilter: 'all' | 'true' | 'false' = 'all';
  categoryFilter = '';
  selectedCurrency: 'INR' | 'USD' | 'EUR' | 'GBP' = 'INR';
  exchangeRates: ExchangeRates | null = null;
  errorMessage: string | null = null;
  successMessage: string | null = null;
  deleteTarget: Course | null = null;
  deleting = false;

  private readonly currencySymbols: Record<string, string> = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
  };

  constructor(private courseService: CourseService) {}

  get currencySymbol(): string {
    return this.currencySymbols[this.selectedCurrency] ?? '';
  }

  convertedFee(feeInInr: number): number {
    if (this.selectedCurrency === 'INR') return feeInInr;
    const rate = this.exchangeRates?.rates[this.selectedCurrency];
    return rate ? feeInInr * rate : feeInInr;
  }

  onCurrencyChange(currency: 'INR' | 'USD' | 'EUR' | 'GBP'): void {
    this.selectedCurrency = currency;
    if (currency !== 'INR' && !this.exchangeRates) {
      this.courseService.getExchangeRates().subscribe({
        next: (data) => (this.exchangeRates = data),
        error: () => {
          this.selectedCurrency = 'INR';
          this.errorMessage = 'Live exchange rates are temporarily unavailable. Showing INR.';
        },
      });
    }
  }

  exportCsv(): void {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Code', 'Title', 'Category', 'Duration (hrs)', `Fee (${this.selectedCurrency})`, 'Batches', 'Status'];
    const rows = this.filteredCourses.map((c) => [
      c.courseCode,
      c.title,
      c.category,
      c.durationHours,
      this.convertedFee(c.fee).toFixed(2),
      c.batchCount,
      c.active ? 'Active' : 'Inactive',
    ]);
    const csv = [headers, ...rows].map((line) => line.map(esc).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `courses-${this.selectedCurrency.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  get categories(): string[] {
    return Array.from(new Set(this.courses.map((c) => c.category))).sort((a, b) =>
      a.localeCompare(b)
    );
  }

  get filteredCourses(): Course[] {
    if (!this.categoryFilter) return this.courses;
    return this.courses.filter((c) => c.category === this.categoryFilter);
  }

  ngOnInit(): void {
    this.loadCourses();
  }

  onSearchChange(val: string): void {
    this.search = val;
    this.loadCourses();
  }

  onFilterChange(val: 'all' | 'true' | 'false'): void {
    this.activeFilter = val;
    this.loadCourses();
  }

  loadCourses(): void {
    this.loading = true;
    const activeParam = this.activeFilter === 'all' ? null : this.activeFilter === 'true';
    this.courseService.getAll(this.search, activeParam).subscribe({
      next: (data) => {
        this.courses = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load courses.').message;
        this.loading = false;
      },
    });
  }

  toggleActive(course: Course): void {
    this.errorMessage = null;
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
          this.successMessage = `Course ${updated.courseCode} marked as ${updated.active ? 'Active' : 'Inactive'}.`;
          this.loadCourses();
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Unable to update course status.').message;
        },
      });
  }

  promptDelete(course: Course): void {
    this.errorMessage = null;
    this.deleteTarget = course;
  }

  confirmDelete(): void {
    const target = this.deleteTarget;
    if (!target) return;
    this.deleting = true;
    this.courseService.delete(target.courseId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.successMessage = `Course ${target.courseCode} deleted.`;
        this.loadCourses();
      },
      error: (err) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.errorMessage = parseApiError(err, 'Cannot delete course.').message;
      },
    });
  }
}
