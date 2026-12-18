# Institute Operations Portal

Centralized **Classroom Training Batch, Course, Trainer, Student & Enrolment Management System** built with **Angular**, **Spring Boot**, and **MySQL 8.x (InnoDB)**.

## Problem Statement & Objective

Training institutes often track courses, trainers, batches, student enrolments, and attendance across disconnected spreadsheets, making it difficult to monitor real-time seat availability, prevent duplicate enrolments, enforce capacity limits, or maintain referential consistency.

**Objective:** Manage the complete operational lifecycle of classroom training batches across five relational entities (`courses`, `trainers`, `students`, `batches`, `enrolments`) with an Angular SPA persisting data in MySQL through Spring Boot REST APIs.

### Target Users & Scope

| Role | Operational Focus |
|---|---|
| **Institute Coordinators** | Maintain course catalogue, schedule batches, allocate trainers, and track KPI/seat capacity utilization. |
| **Admissions Staff** | Register students, enrol learners into open cohorts, manage waitlists, and handle withdrawals. |
| **Trainers** | Review assigned batches, inspect rosters, and update student attendance percentages and remarks. |

- **In-Scope:** Course/Trainer/Student masters, batch scheduling, trainer assignment, capacity-checked enrolment, duplicate active enrolment prevention, safe deactivation/cancellation, batch rosters, and attendance percentage tracking.
- **Out-of-Scope:** LMS video/quiz hosting, payment/fee gateways, and authentication/JWT login flows.

## Database Design & ER Diagram (MySQL 8.x InnoDB)

```mermaid
erDiagram
    COURSE ||--o{ BATCH : "offers (1 : 0..N)"
    TRAINER ||--o{ BATCH : "conducts (1 : 0..N)"
    STUDENT ||--o{ ENROLMENT : "enrols via (1 : 0..N)"
    BATCH ||--o{ ENROLMENT : "has (1 : 0..N)"

    COURSE {
        bigint courseId PK
        varchar courseCode UK
        varchar title
        varchar category
        int durationHours
        decimal fee
        text description
        boolean active
    }
    TRAINER {
        bigint trainerId PK
        varchar trainerCode UK
        varchar fullName
        varchar email UK
        varchar phone
        varchar expertise
        boolean active
    }
    STUDENT {
        bigint studentId PK
        varchar studentCode UK
        varchar fullName
        varchar email UK
        varchar phone
        varchar qualification
        date registrationDate
        varchar status
    }
    BATCH {
        bigint batchId PK
        varchar batchCode UK
        bigint courseId FK
        bigint trainerId FK
        date startDate
        date endDate
        varchar mode
        int capacity
        varchar status
    }
    ENROLMENT {
        bigint enrolmentId PK
        bigint studentId FK
        bigint batchId FK
        date enrolmentDate
        varchar status
        decimal attendancePercentage
        varchar remarks
    }
```

## Core Business Rules

- **BR-01 (Batch Capacity Check):** Enrolling or activating a student as `Enrolled` locks the batch row (`PESSIMISTIC_WRITE`) and rejects the request with `409 Conflict` if active `Enrolled` count `>= batch.capacity`.
- **BR-02 (Duplicate Enrolment Guard):** Prevents a student from holding more than one active enrolment (`Enrolled` or `Waitlisted`) in the same batch (`409 Conflict`).
- **BR-03 (Safe Delete / Deactivation):** Hard-deleting any Course, Trainer, Student, or Batch with dependent records is blocked with `409 Conflict`; staff deactivate (`active = false` / `Inactive`) or cancel (`status = 'Cancelled'`) instead.
- **BR-04 (Enrolment Lifecycle):** Allowed statuses are `Enrolled`, `Waitlisted`, `Completed`, `Withdrawn`. Setting status to `Withdrawn` immediately frees a seat.
- **BR-05 (Data Integrity):** Enforces unique business codes/emails, `endDate >= startDate`, `durationHours > 0`, `capacity >= 1`, `fee >= 0`, and `attendancePercentage` in `0.00–100.00`.

## Project Structure

```text
.
├── institute-portal-api/                         # Spring Boot 4 / Java 17+ REST API
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/institute/portal/
│       │   ├── config/                           # CorsConfig
│       │   ├── controller/                       # Course, Trainer, Student, Batch, Enrolment, Dashboard controllers
│       │   ├── dto/                              # Request/Response records & DashboardSummaryDto
│       │   ├── entity/                           # 5 JPA @Entity classes
│       │   ├── exception/                        # GlobalExceptionHandler & ApiErrorResponse
│       │   ├── repository/                       # Spring Data JPA repositories
│       │   └── service/                          # Service contracts + service/impl/ implementations
│       ├── main/resources/
│       │   ├── application.properties            # Uses env vars (no hardcoded secrets)
│       │   └── schema-and-data.sql               # MySQL 8.x InnoDB DDL + sample seed rows
│       └── test/java/com/institute/portal/       # End-to-end integration tests (TC-01..TC-08)
├── institute-portal-ui/                          # Angular 17 SPA (Router, Reactive Forms, HttpClient, Bootstrap 5)
│   ├── package.json
│   └── src/app/
│       ├── core/models/                          # TypeScript interfaces & API error parser
│       ├── core/services/                        # HttpClient services for all resources
│       ├── shared/components/                    # Each component in its own folder (navbar, status-badge, alert-banner, confirm-dialog, data-table, loading-spinner)
│       └── features/                             # Feature modules with component-wise folders (dashboard, courses/*, trainers/*, students/*, batches/*, enrolments/*)
└── Institute_Operations_Portal.postman_collection.json
```

## Prerequisites

- **Java 17+** & **Apache Maven 3.9+**
- **Node.js 20+** & **npm 10+**
- **MySQL 8.x+** (InnoDB) & MySQL Workbench (optional GUI)

## 1. Database Setup (MySQL)

Run the schema and seed script in MySQL Workbench or MySQL CLI:

```powershell
& "C:\Program Files\MySQL\MySQL Server 26.10\bin\mysql.exe" -u root -p < ".\institute-portal-api\src\main\resources\schema-and-data.sql"
```

## 2. Run the Spring Boot Backend

Database credentials are read from environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) so no secrets are stored in Git.

```powershell
cd institute-portal-api
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "<your-mysql-password>"
mvn spring-boot:run
```

The API listens on `http://localhost:8080` with CORS enabled for `http://localhost:4200`.

### Run Backend Integration Tests (`TC-01`–`TC-08`)

```powershell
cd institute-portal-api
mvn test
```

## 3. Run the Angular Frontend

```powershell
cd institute-portal-ui
npm install
npm start
```

Open `http://localhost:4200` in your browser. Run frontend unit tests and production build with:

```powershell
cd institute-portal-ui
npx ng test --watch=false
npm run build
```

## REST API Summary

| Resource | Endpoints | Notes |
|---|---|---|
| Dashboard | `GET /api/dashboard/summary` | KPI counts + batch capacity utilization |
| Courses | `GET/POST /api/courses`, `GET/PUT/DELETE /api/courses/{id}` | `?search=&active=`; delete blocked (`409`) if batches exist |
| Trainers | `GET/POST /api/trainers`, `GET/PUT/DELETE /api/trainers/{id}` | `?search=&active=`; delete blocked (`409`) if batches exist |
| Students | `GET/POST /api/students`, `GET/PUT/DELETE /api/students/{id}` | `?search=&status=`; delete blocked (`409`) if enrolments exist |
| Batches | `GET/POST /api/batches`, `GET/PUT/DELETE /api/batches/{id}` | `?search=&status=&courseId=&trainerId=`; returns `enrolledCount` & `remainingSeats` |
| Enrolments | `GET/POST /api/enrolments`, `GET/PUT/DELETE /api/enrolments/{id}` | `?batchId=&studentId=&status=`; enforces capacity (`BR-01`) & duplicate guard (`BR-02`) |

## Postman Verification

Import [Institute_Operations_Portal.postman_collection.json](./Institute_Operations_Portal.postman_collection.json) into Postman for complete `GET`, `POST`, `PUT`, `DELETE`, `409 Conflict`, and `400 Bad Request` verification across all endpoints.
