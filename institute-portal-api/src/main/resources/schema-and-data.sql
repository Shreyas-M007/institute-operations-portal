-- Institute Operations Portal — MySQL 8.x InnoDB Schema & Sample Data
CREATE DATABASE IF NOT EXISTS institute_portal
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE institute_portal;

CREATE TABLE IF NOT EXISTS courses (
    courseId BIGINT NOT NULL AUTO_INCREMENT,
    courseCode VARCHAR(20) NOT NULL,
    title VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    durationHours INT NOT NULL,
    fee DECIMAL(10,2) NOT NULL,
    description TEXT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (courseId),
    CONSTRAINT uk_courses_code UNIQUE (courseCode),
    CONSTRAINT chk_courses_duration CHECK (durationHours > 0),
    CONSTRAINT chk_courses_fee CHECK (fee >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS trainers (
    trainerId BIGINT NOT NULL AUTO_INCREMENT,
    trainerCode VARCHAR(20) NOT NULL,
    fullName VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    expertise VARCHAR(150) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (trainerId),
    CONSTRAINT uk_trainers_code UNIQUE (trainerCode),
    CONSTRAINT uk_trainers_email UNIQUE (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS students (
    studentId BIGINT NOT NULL AUTO_INCREMENT,
    studentCode VARCHAR(20) NOT NULL,
    fullName VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    qualification VARCHAR(100) NOT NULL,
    registrationDate DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Active',
    PRIMARY KEY (studentId),
    CONSTRAINT uk_students_code UNIQUE (studentCode),
    CONSTRAINT uk_students_email UNIQUE (email),
    CONSTRAINT chk_students_status CHECK (status IN ('Active', 'Inactive'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS batches (
    batchId BIGINT NOT NULL AUTO_INCREMENT,
    batchCode VARCHAR(25) NOT NULL,
    courseId BIGINT NOT NULL,
    trainerId BIGINT NOT NULL,
    startDate DATE NOT NULL,
    endDate DATE NOT NULL,
    mode VARCHAR(20) NOT NULL,
    capacity INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Scheduled',
    PRIMARY KEY (batchId),
    CONSTRAINT uk_batches_code UNIQUE (batchCode),
    CONSTRAINT fk_batches_course FOREIGN KEY (courseId) REFERENCES courses(courseId) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_batches_trainer FOREIGN KEY (trainerId) REFERENCES trainers(trainerId) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_batches_dates CHECK (endDate >= startDate),
    CONSTRAINT chk_batches_mode CHECK (mode IN ('Classroom', 'Online', 'Hybrid')),
    CONSTRAINT chk_batches_capacity CHECK (capacity > 0),
    CONSTRAINT chk_batches_status CHECK (status IN ('Scheduled', 'Running', 'Completed', 'Cancelled'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enrolments (
    enrolmentId BIGINT NOT NULL AUTO_INCREMENT,
    studentId BIGINT NOT NULL,
    batchId BIGINT NOT NULL,
    enrolmentDate DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Enrolled',
    attendancePercentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    remarks VARCHAR(255) NULL,
    PRIMARY KEY (enrolmentId),
    CONSTRAINT fk_enrolments_student FOREIGN KEY (studentId) REFERENCES students(studentId) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_enrolments_batch FOREIGN KEY (batchId) REFERENCES batches(batchId) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_enrolments_status CHECK (status IN ('Enrolled', 'Waitlisted', 'Completed', 'Withdrawn')),
    CONSTRAINT chk_enrolments_attendance CHECK (attendancePercentage >= 0.00 AND attendancePercentage <= 100.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample Seed Data
INSERT IGNORE INTO courses (courseId, courseCode, title, category, durationHours, fee, description, active) VALUES
(1, 'JFS-101', 'Java Full Stack Engineering', 'Software Engineering', 160, 28000.00, 'Core Java, Spring Boot REST APIs, MySQL relational persistence, and Angular SPAs.', TRUE),
(2, 'ANG-202', 'Enterprise Angular Architecture', 'Frontend Development', 72, 14500.00, 'Reactive Forms, RxJS patterns, component design, and REST integration.', TRUE),
(3, 'SQL-105', 'MySQL Database Design & Tuning', 'Data Engineering', 48, 11000.00, 'Normalization, InnoDB indexing, constraints, and query optimization.', TRUE),
(4, 'DEV-301', 'Cloud & Container Operations', 'DevOps', 64, 18000.00, 'Docker packaging, CI/CD pipelines, and production health diagnostics.', TRUE),
(5, 'PYT-090', 'Legacy Scripting Foundations', 'Programming', 36, 7500.00, 'Archived introductory scripting track.', FALSE);

INSERT IGNORE INTO trainers (trainerId, trainerCode, fullName, email, phone, expertise, active) VALUES
(1, 'TRN-001', 'Dr. Arvind Kulkarni', 'arvind.kulkarni@institute.example', '+919845011223', 'Java, Spring Boot, Distributed Systems', TRUE),
(2, 'TRN-002', 'Meera Nair', 'meera.nair@institute.example', '+919845022334', 'Angular, TypeScript, UI Architecture', TRUE),
(3, 'TRN-003', 'Rohan Deshmukh', 'rohan.deshmukh@institute.example', '+919845033445', 'MySQL, Data Modeling, Performance Tuning', TRUE),
(4, 'TRN-004', 'Kavita Sharma', 'kavita.sharma@institute.example', '+919845044556', 'Docker, Linux, Release Automation', FALSE);

INSERT IGNORE INTO students (studentId, studentCode, fullName, email, phone, qualification, registrationDate, status) VALUES
(1, 'STU-2026-001', 'Aarav Mehta', 'aarav.mehta@student.example', '9880100001', 'B.E. Computer Science', '2026-10-05', 'Active'),
(2, 'STU-2026-002', 'Diya Menon', 'diya.menon@student.example', '9880100002', 'B.Tech Information Science', '2026-10-08', 'Active'),
(3, 'STU-2026-003', 'Karthik Rao', 'karthik.rao@student.example', '9880100003', 'MCA', '2026-10-12', 'Active'),
(4, 'STU-2026-004', 'Sneha Iyer', 'sneha.iyer@student.example', '9880100004', 'B.Sc Computer Applications', '2026-10-15', 'Active'),
(5, 'STU-2026-005', 'Vikram Joshi', 'vikram.joshi@student.example', '9880100005', 'B.E. Electronics', '2026-10-20', 'Active'),
(6, 'STU-2026-006', 'Neha Verma', 'neha.verma@student.example', '9880100006', 'M.Sc Data Science', '2026-11-02', 'Active'),
(7, 'STU-2026-007', 'Siddharth Pillai', 'siddharth.pillai@student.example', '9880100007', 'BCA', '2026-11-10', 'Active'),
(8, 'STU-2026-008', 'Pooja Bhat', 'pooja.bhat@student.example', '9880100008', 'B.Com', '2026-09-18', 'Inactive');

INSERT IGNORE INTO batches (batchId, batchCode, courseId, trainerId, startDate, endDate, mode, capacity, status) VALUES
(1, 'BATCH-2026-JFS-01', 1, 1, '2026-11-01', '2027-01-30', 'Classroom', 25, 'Running'),
(2, 'BATCH-2026-ANG-02', 2, 2, '2026-11-15', '2026-12-28', 'Hybrid', 3, 'Running'),
(3, 'BATCH-2026-SQL-03', 3, 3, '2027-01-05', '2027-02-10', 'Online', 20, 'Scheduled'),
(4, 'BATCH-2026-DEV-04', 4, 1, '2026-08-01', '2026-09-25', 'Classroom', 18, 'Completed'),
(5, 'BATCH-2026-JFS-05', 1, 2, '2027-02-01', '2027-04-30', 'Classroom', 2, 'Scheduled');

INSERT IGNORE INTO enrolments (enrolmentId, studentId, batchId, enrolmentDate, status, attendancePercentage, remarks) VALUES
(1, 1, 1, '2026-10-25', 'Enrolled', 92.50, 'Consistent lab attendance'),
(2, 2, 1, '2026-10-26', 'Enrolled', 88.00, 'Strong Spring Boot module performance'),
(3, 3, 1, '2026-10-28', 'Enrolled', 79.25, 'Needs extra SQL join practice'),
(4, 4, 2, '2026-11-08', 'Enrolled', 95.00, 'Lead presenter for UI review'),
(5, 5, 2, '2026-11-09', 'Enrolled', 84.50, 'On track'),
(6, 6, 2, '2026-11-10', 'Enrolled', 90.00, 'Batch at full capacity (3/3)'),
(7, 7, 2, '2026-11-12', 'Waitlisted', 0.00, 'Waiting for seat availability'),
(8, 1, 4, '2026-07-20', 'Completed', 96.00, 'Graduated with distinction'),
(9, 2, 3, '2026-12-01', 'Enrolled', 0.00, 'Upcoming cohort'),
(10, 5, 3, '2026-12-02', 'Withdrawn', 0.00, 'Shifted to evening cohort');
