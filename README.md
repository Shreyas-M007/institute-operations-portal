# Institute Operations Portal

Classroom training management system built with Angular, Spring Boot, and MySQL for handling courses, trainers, students, batches, and enrolments.

## Tech Stack

- **Backend:** Java 17+, Spring Boot 4, Spring Data JPA, Springdoc OpenAPI (Swagger UI)
- **Frontend:** Angular 17 (NgModule), TypeScript, Bootstrap 5, Bootstrap Icons
- **Database:** MySQL 8.x (InnoDB)

## Project Structure

```text
.
├── institute-portal-api/
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/java/com/institute/portal/
│       │   ├── controller/       # REST controllers with @CrossOrigin and ResponseEntity
│       │   ├── entity/           # Course, Trainer, Student, Batch, Enrolment entities
│       │   ├── exception/        # Custom exceptions and GlobalExceptionHandler
│       │   ├── repository/       # Spring Data JPA repositories
│       │   └── service/          # Service interfaces and ServiceImpl classes
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── schema-and-data.sql
│       └── test/java/com/institute/portal/
└── institute-portal-ui/
    ├── package.json
    ├── angular.json
    └── src/
        ├── assets/               # Static assets
        ├── favicon.ico
        └── app/
            ├── app.module.ts
            ├── app-routing.module.ts
            ├── app.component.*
            ├── core/             # Models and HttpClient services
            ├── shared/           # Reusable UI components and form helpers
            └── features/         # Dashboard, courses, trainers, students, batches, enrolments
```

## Setup and Running

### 1. Database Setup

Run `institute-portal-api/src/main/resources/schema-and-data.sql` in MySQL Workbench or MySQL CLI to create the `institute_portal` database and sample records.

### 2. Run the Backend

Set your database credentials via environment variables (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) and start Spring Boot:

```powershell
cd institute-portal-api
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "<your-mysql-password>"
.\mvnw.cmd spring-boot:run
```

Backend runs on `http://localhost:8080` and Swagger UI is available at `http://localhost:8080/swagger-ui.html`.

Run backend tests:

```powershell
cd institute-portal-api
.\mvnw.cmd test
```

### 3. Run the Frontend

```powershell
cd institute-portal-ui
npm install
npm start
```

Open `http://localhost:4200` in your browser. Run frontend tests and production build with:

```powershell
cd institute-portal-ui
npx ng test --watch=false
npm run build
```

## API Endpoints

| Resource | Endpoints |
|---|---|
| Dashboard | `GET /api/dashboard/summary` |
| Courses | `GET/POST /api/courses`, `POST /api/courses/bulk`, `GET /api/courses/category/{category}`, `GET/PUT/DELETE /api/courses/{id}` |
| Trainers | `GET/POST /api/trainers`, `POST /api/trainers/bulk`, `GET/PUT/DELETE /api/trainers/{id}` |
| Students | `GET/POST /api/students`, `POST /api/students/bulk`, `GET /api/students/status/{status}`, `GET/PUT/DELETE /api/students/{id}` |
| Batches | `GET/POST /api/batches`, `POST /api/batches/bulk`, `GET /api/batches/status/{status}`, `GET/PUT/DELETE /api/batches/{id}`, `GET /api/batches/{id}/roster` |
| Enrolments | `GET/POST /api/enrolments`, `POST /api/enrolments/bulk`, `GET /api/enrolments/batch/{batchId}`, `GET /api/enrolments/student/{studentId}`, `GET/PUT/DELETE /api/enrolments/{id}`, `PATCH /api/enrolments/{id}/withdraw` |
