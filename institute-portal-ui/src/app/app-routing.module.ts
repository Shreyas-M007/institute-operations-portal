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

const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'courses', component: CourseListComponent },
  { path: 'courses/new', component: CourseFormComponent },
  { path: 'courses/:id/edit', component: CourseFormComponent },
  { path: 'courses/:id', component: CourseDetailComponent },
  { path: 'trainers', component: TrainerListComponent },
  { path: 'trainers/new', component: TrainerFormComponent },
  { path: 'trainers/:id/edit', component: TrainerFormComponent },
  { path: 'trainers/:id', component: TrainerDetailComponent },
  { path: 'students', component: StudentListComponent },
  { path: 'students/new', component: StudentFormComponent },
  { path: 'students/:id/edit', component: StudentFormComponent },
  { path: 'students/:id', component: StudentDetailComponent },
  { path: 'batches', component: BatchListComponent },
  { path: 'batches/new', component: BatchFormComponent },
  { path: 'batches/:id/edit', component: BatchFormComponent },
  { path: 'batches/:id/roster', component: BatchRosterComponent },
  { path: 'batches/:id', component: BatchDetailComponent },
  { path: 'enrolments', component: EnrolmentListComponent },
  { path: 'enrolments/new', component: EnrolmentFormComponent },
  { path: '**', redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
