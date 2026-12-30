import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { StatusBadgeComponent } from './shared/components/status-badge/status-badge.component';
import { AlertBannerComponent } from './shared/components/alert-banner/alert-banner.component';
import { ConfirmDialogComponent } from './shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent } from './shared/components/data-table/data-table.component';
import { LoadingSpinnerComponent } from './shared/components/loading-spinner/loading-spinner.component';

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
import { AttendanceEditorComponent } from './features/enrolments/attendance-editor/attendance-editor.component';
import { LoginComponent } from './features/auth/login.component';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    ConfirmDialogComponent,
    DataTableComponent,
    LoadingSpinnerComponent,
    DashboardComponent,
    CourseListComponent,
    CourseFormComponent,
    CourseDetailComponent,
    TrainerListComponent,
    TrainerFormComponent,
    TrainerDetailComponent,
    StudentListComponent,
    StudentFormComponent,
    StudentDetailComponent,
    BatchListComponent,
    BatchFormComponent,
    BatchDetailComponent,
    BatchRosterComponent,
    EnrolmentListComponent,
    EnrolmentFormComponent,
    AttendanceEditorComponent,
    LoginComponent,
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    AppRoutingModule,
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
