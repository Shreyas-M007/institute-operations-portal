import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'courses',
    loadComponent: () =>
      import('./features/courses/course-list/course-list.component').then(
        (m) => m.CourseListComponent
      ),
  },
  {
    path: 'courses/new',
    loadComponent: () =>
      import('./features/courses/course-form/course-form.component').then(
        (m) => m.CourseFormComponent
      ),
  },
  {
    path: 'courses/:id/edit',
    loadComponent: () =>
      import('./features/courses/course-form/course-form.component').then(
        (m) => m.CourseFormComponent
      ),
  },
  {
    path: 'courses/:id',
    loadComponent: () =>
      import('./features/courses/course-detail/course-detail.component').then(
        (m) => m.CourseDetailComponent
      ),
  },
  {
    path: 'trainers',
    loadComponent: () =>
      import('./features/trainers/trainer-list/trainer-list.component').then(
        (m) => m.TrainerListComponent
      ),
  },
  {
    path: 'trainers/new',
    loadComponent: () =>
      import('./features/trainers/trainer-form/trainer-form.component').then(
        (m) => m.TrainerFormComponent
      ),
  },
  {
    path: 'trainers/:id/edit',
    loadComponent: () =>
      import('./features/trainers/trainer-form/trainer-form.component').then(
        (m) => m.TrainerFormComponent
      ),
  },
  {
    path: 'trainers/:id',
    loadComponent: () =>
      import('./features/trainers/trainer-detail/trainer-detail.component').then(
        (m) => m.TrainerDetailComponent
      ),
  },
  {
    path: 'students',
    loadComponent: () =>
      import('./features/students/student-list/student-list.component').then(
        (m) => m.StudentListComponent
      ),
  },
  {
    path: 'students/new',
    loadComponent: () =>
      import('./features/students/student-form/student-form.component').then(
        (m) => m.StudentFormComponent
      ),
  },
  {
    path: 'students/:id/edit',
    loadComponent: () =>
      import('./features/students/student-form/student-form.component').then(
        (m) => m.StudentFormComponent
      ),
  },
  {
    path: 'students/:id',
    loadComponent: () =>
      import('./features/students/student-detail/student-detail.component').then(
        (m) => m.StudentDetailComponent
      ),
  },
  {
    path: 'batches',
    loadComponent: () =>
      import('./features/batches/batch-list/batch-list.component').then(
        (m) => m.BatchListComponent
      ),
  },
  {
    path: 'batches/new',
    loadComponent: () =>
      import('./features/batches/batch-form/batch-form.component').then(
        (m) => m.BatchFormComponent
      ),
  },
  {
    path: 'batches/:id/edit',
    loadComponent: () =>
      import('./features/batches/batch-form/batch-form.component').then(
        (m) => m.BatchFormComponent
      ),
  },
  {
    path: 'batches/:id/roster',
    loadComponent: () =>
      import('./features/batches/batch-roster/batch-roster.component').then(
        (m) => m.BatchRosterComponent
      ),
  },
  {
    path: 'batches/:id',
    loadComponent: () =>
      import('./features/batches/batch-detail/batch-detail.component').then(
        (m) => m.BatchDetailComponent
      ),
  },
  {
    path: 'enrolments',
    loadComponent: () =>
      import('./features/enrolments/enrolment-list/enrolment-list.component').then(
        (m) => m.EnrolmentListComponent
      ),
  },
  {
    path: 'enrolments/new',
    loadComponent: () =>
      import('./features/enrolments/enrolment-form/enrolment-form.component').then(
        (m) => m.EnrolmentFormComponent
      ),
  },
  { path: '**', redirectTo: 'dashboard' },
];
