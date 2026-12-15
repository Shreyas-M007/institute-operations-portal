# Institute Operations Portal

Classroom Training Batch, Course, Trainer, Student & Enrolment Management System built with **Angular**, **Spring Boot**, and **MySQL 8.x (InnoDB)**.

## Project Structure

```
.
├── institute-portal-api/                         # Spring Boot 4 / Java 17+ REST API
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/institute/portal/
│       │   ├── config/                           # CorsConfig
│       │   ├── controller/                       # Course, Trainer, Student, Batch, Enrolment, Dashboard controllers
│       │   ├── dto/                              # Request/Response records & DashboardSummaryDto
│       │   ├── entity/                           # 5 JPA @Entity classes (courses, trainers, students, batches, enrolments)
│       │   ├── exception/                        # GlobalExceptionHandler & ApiErrorResponse
│       │   ├── repository/                       # Spring Data JPA repositories
│       │   └── service/                          # Transactional business rule enforcement
│       └── resources/
│           ├── application.properties            # Uses env vars (no hardcoded secrets)
│           └── schema-and-data.sql               # MySQL 8.x InnoDB DDL + sample seed rows
├── institute-portal-ui/                          # Angular SPA (Router, Reactive Forms, HttpClient, Bootstrap 5)
│   ├── package.json
│   └── src/app/
│       ├── core/models/                          # TypeScript interfaces & API error parser
│       ├── core/services/                        # HttpClient services for all resources
│       ├── shared/components/                    # navbar, status-badge, alert-banner, confirm-dialog, data-table, loading-spinner
│       └── features/                             # dashboard, courses, trainers, students, batches, enrolments
└── Institute_Operations_Portal.postman_collection.json
```

## Prerequisites

- **Java 17+** (verified with OpenJDK 25) & **Apache Maven 3.9+**
- **Node.js 20+** & **npm 10+** (verified with Node 24 / npm 11, Angular CLI 22)
- **MySQL 8.x** (InnoDB) & MySQL Workbench (optional GUI)

## 1. Database Setup (MySQL)

Run the schema and seed script in MySQL Workbench or MySQL CLI:

```powershell
& "C:\Program Files\MySQL\MySQL Server 26.10\bin\mysql.exe" -u root -p < ".\institute-portal-api\src\main\resources\schema-and-data.sql"
```

This creates the `institute_portal` database with 5 InnoDB tables (`courses`, `trainers`, `students`, `batches`, `enrolments`), foreign-key constraints, unique keys, check constraints, and sample data.

## 2. Run the Spring Boot Backend

Database credentials are read from environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) so no secrets are stored in Git.

```powershell
cd institute-portal-api
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "<your-mysql-password>"
mvn spring-boot:run
```

The API listens on `http://localhost:8080` with CORS enabled for `http://localhost:4200`.

### Run Backend Integration Tests

Automated integration tests cover `TC-01` through `TC-08` using an isolated H2 MySQL-mode test profile:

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

Open `http://localhost:4200` in your browser.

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

Import [Institute_Operations_Portal.postman_collection.json](./Institute_Operations_Portal.postman_collection.json) into Postman. It includes positive CRUD calls plus negative verification requests for `409 Conflict` (full batch, duplicate active enrolment, safe delete guard) and `400 Bad Request` (validation errors).
