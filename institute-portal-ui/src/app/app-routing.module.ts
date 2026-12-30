import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { DashboardComponent } from './features/dashboard/dashboard.component';
import { CourseListComponent } from './features/courses/course-list/course-list.component';
import { CourseFormComponent } from './features/courses/course-form/course-form.component';
import { CourseDetailComponent } from './features/courses/course-detail/course-detail.component';
import { TrainerListComponent } from './features/trainers/trainer-list/trainer-list.component';
import { TrainerFormComponent } from './features/trainers/trainer-form/trainer-form.component';
import { TrainerDetailComponent } from './features/trainers/trainer-detail/trainer-detail.component';
import { StudentListComponent } from './features/students/student-list/student-list.component';
import { StudentFormComponent } from './features/students/student-form/student-form.component';
import { StudentDetailComponent } from './features/students/student-detail/student-detail.component';
import { BatchListComponent } from './features/batches/batch-list/batch-list.component';
import { BatchFormComponent } from './features/batches/batch-form/batch-form.component';
import { BatchDetailComponent } from './features/batches/batch-detail/batch-detail.component';
import { BatchRosterComponent } from './features/batches/batch-roster/batch-roster.component';
import { EnrolmentListComponent } from './features/enrolments/enrolment-list/enrolment-list.component';
import { EnrolmentFormComponent } from './features/enrolments/enrolment-form/enrolment-form.component';
import { LoginComponent } from './features/auth/login.component';
import { authGuard } from './core/guards/auth.guard';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'courses', component: CourseListComponent, canActivate: [authGuard] },
  { path: 'courses/new', component: CourseFormComponent, canActivate: [authGuard] },
  { path: 'courses/:id/edit', component: CourseFormComponent, canActivate: [authGuard] },
  // Public so scanning the Course QR code on a phone opens course details directly
  { path: 'courses/:id', component: CourseDetailComponent },
  { path: 'trainers', component: TrainerListComponent, canActivate: [authGuard] },
  { path: 'trainers/new', component: TrainerFormComponent, canActivate: [authGuard] },
  { path: 'trainers/:id/edit', component: TrainerFormComponent, canActivate: [authGuard] },
  { path: 'trainers/:id', component: TrainerDetailComponent, canActivate: [authGuard] },
  { path: 'students', component: StudentListComponent, canActivate: [authGuard] },
  { path: 'students/new', component: StudentFormComponent, canActivate: [authGuard] },
  { path: 'students/:id/edit', component: StudentFormComponent, canActivate: [authGuard] },
  { path: 'students/:id', component: StudentDetailComponent, canActivate: [authGuard] },
  { path: 'batches', component: BatchListComponent, canActivate: [authGuard] },
  { path: 'batches/new', component: BatchFormComponent, canActivate: [authGuard] },
  { path: 'batches/:id/edit', component: BatchFormComponent, canActivate: [authGuard] },
  { path: 'batches/:id/roster', component: BatchRosterComponent, canActivate: [authGuard] },
  { path: 'batches/:id', component: BatchDetailComponent, canActivate: [authGuard] },
  { path: 'enrolments', component: EnrolmentListComponent, canActivate: [authGuard] },
  { path: 'enrolments/new', component: EnrolmentFormComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
