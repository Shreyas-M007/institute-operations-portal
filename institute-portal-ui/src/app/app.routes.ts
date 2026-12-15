import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'courses',
    loadComponent: () => import('./features/courses/course-list').then((m) => m.CourseList),
  },
  {
    path: 'courses/new',
    loadComponent: () => import('./features/courses/course-form').then((m) => m.CourseForm),
  },
  {
    path: 'courses/:id/edit',
    loadComponent: () => import('./features/courses/course-form').then((m) => m.CourseForm),
  },
  {
    path: 'courses/:id',
    loadComponent: () => import('./features/courses/course-detail').then((m) => m.CourseDetail),
  },
  {
    path: 'trainers',
    loadComponent: () => import('./features/trainers/trainer-list').then((m) => m.TrainerList),
  },
  {
    path: 'trainers/new',
    loadComponent: () => import('./features/trainers/trainer-form').then((m) => m.TrainerForm),
  },
  {
    path: 'trainers/:id/edit',
    loadComponent: () => import('./features/trainers/trainer-form').then((m) => m.TrainerForm),
  },
  {
    path: 'trainers/:id',
    loadComponent: () => import('./features/trainers/trainer-detail').then((m) => m.TrainerDetail),
  },
  {
    path: 'students',
    loadComponent: () => import('./features/students/student-list').then((m) => m.StudentList),
  },
  {
    path: 'students/new',
    loadComponent: () => import('./features/students/student-form').then((m) => m.StudentForm),
  },
  {
    path: 'students/:id/edit',
    loadComponent: () => import('./features/students/student-form').then((m) => m.StudentForm),
  },
  {
    path: 'students/:id',
    loadComponent: () => import('./features/students/student-detail').then((m) => m.StudentDetail),
  },
  {
    path: 'batches',
    loadComponent: () => import('./features/batches/batch-list').then((m) => m.BatchList),
  },
  {
    path: 'batches/new',
    loadComponent: () => import('./features/batches/batch-form').then((m) => m.BatchForm),
  },
  {
    path: 'batches/:id/edit',
    loadComponent: () => import('./features/batches/batch-form').then((m) => m.BatchForm),
  },
  {
    path: 'batches/:id/roster',
    loadComponent: () => import('./features/batches/batch-roster').then((m) => m.BatchRoster),
  },
  {
    path: 'batches/:id',
    loadComponent: () => import('./features/batches/batch-detail').then((m) => m.BatchDetail),
  },
  {
    path: 'enrolments',
    loadComponent: () => import('./features/enrolments/enrolment-list').then((m) => m.EnrolmentList),
  },
  {
    path: 'enrolments/new',
    loadComponent: () => import('./features/enrolments/enrolment-form').then((m) => m.EnrolmentForm),
  },
  { path: '**', redirectTo: 'dashboard' },
];
