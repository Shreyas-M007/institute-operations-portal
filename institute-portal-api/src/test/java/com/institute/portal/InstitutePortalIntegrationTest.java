package com.institute.portal;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class InstitutePortalIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void fullLifecycleAndAllBusinessRules() throws Exception {
        // TC-01: Create valid Course, Trainer, two Students, and schedule a Batch (capacity=1)
        Number courseId = createAndExtractId("/api/courses", """
                {
                  "courseCode": "TEST-JFS-1",
                  "title": "Java Full Stack Bootcamp",
                  "category": "Software Engineering",
                  "durationHours": 120,
                  "fee": 25000.00,
                  "description": "End-to-end classroom track",
                  "active": true
                }
                """, "$.courseId");

        Number trainerId = createAndExtractId("/api/trainers", """
                {
                  "trainerCode": "TRN-T1",
                  "fullName": "Dr. Kavya Rao",
                  "email": "kavya.rao@test.example",
                  "phone": "+919845099881",
                  "expertise": "Spring Boot & Angular",
                  "active": true
                }
                """, "$.trainerId");

        Number trainer2Id = createAndExtractId("/api/trainers", """
                {
                  "trainerCode": "TRN-T2",
                  "fullName": "Vikram Sethi",
                  "email": "vikram.sethi@test.example",
                  "phone": "9845099882",
                  "expertise": "MySQL & Architecture",
                  "active": true
                }
                """, "$.trainerId");

        Number student1Id = createAndExtractId("/api/students", """
                {
                  "studentCode": "STU-T1",
                  "fullName": "Ananya Krishnan",
                  "email": "ananya@test.example",
                  "phone": "9880112233",
                  "qualification": "B.E. CSE",
                  "registrationDate": "2026-12-01",
                  "status": "Active"
                }
                """, "$.studentId");

        Number student2Id = createAndExtractId("/api/students", """
                {
                  "studentCode": "STU-T2",
                  "fullName": "Rohan Kulkarni",
                  "email": "rohan@test.example",
                  "phone": "9880112244",
                  "qualification": "MCA",
                  "registrationDate": "2026-12-02",
                  "status": "Active"
                }
                """, "$.studentId");

        Number batchId = createAndExtractId("/api/batches", """
                {
                  "batchCode": "BATCH-T1",
                  "courseId": %d,
                  "trainerId": %d,
                  "startDate": "2026-12-20",
                  "endDate": "2027-02-20",
                  "mode": "Classroom",
                  "capacity": 1,
                  "status": "Running"
                }
                """.formatted(courseId.longValue(), trainerId.longValue()), "$.batchId");

        // Verify batch initial capacity counters
        mockMvc.perform(get("/api/batches/" + batchId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCount").value(0))
                .andExpect(jsonPath("$.remainingSeats").value(1));

        // TC-02: Enrol student1 -> 201 Created, active count increments, roster shows student
        Number enrolment1Id = createAndExtractId("/api/enrolments", """
                {
                  "studentId": %d,
                  "batchId": %d,
                  "enrolmentDate": "2026-12-15",
                  "status": "Enrolled",
                  "attendancePercentage": 85.50,
                  "remarks": "Initial seat"
                }
                """.formatted(student1Id.longValue(), batchId.longValue()), "$.enrolmentId");

        mockMvc.perform(get("/api/enrolments").param("batchId", String.valueOf(batchId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].studentCode").value("STU-T1"));

        mockMvc.perform(get("/api/batches/" + batchId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCount").value(1))
                .andExpect(jsonPath("$.remainingSeats").value(0));

        // TC-04: Duplicate active enrolment rejected with 409 Conflict
        mockMvc.perform(post("/api/enrolments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentId": %d,
                                  "batchId": %d,
                                  "status": "Enrolled"
                                }
                                """.formatted(student1Id.longValue(), batchId.longValue())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message", containsString("already holds an active enrolment")));

        // TC-03: Full batch rejection when enrolling student2 -> 409 Conflict
        mockMvc.perform(post("/api/enrolments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentId": %d,
                                  "batchId": %d,
                                  "status": "Enrolled"
                                }
                                """.formatted(student2Id.longValue(), batchId.longValue())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message", containsString("maximum capacity (1/1)")));

        // TC-05: Update batch dates & trainer reassignment
        mockMvc.perform(put("/api/batches/" + batchId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "batchCode": "BATCH-T1",
                                  "courseId": %d,
                                  "trainerId": %d,
                                  "startDate": "2026-12-22",
                                  "endDate": "2027-02-28",
                                  "mode": "Hybrid",
                                  "capacity": 1,
                                  "status": "Running"
                                }
                                """.formatted(courseId.longValue(), trainer2Id.longValue())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.trainerId").value(trainer2Id.longValue()))
                .andExpect(jsonPath("$.mode").value("Hybrid"))
                .andExpect(jsonPath("$.endDate").value("2027-02-28"));

        // TC-06: Withdraw enrolment -> active count decreases & seat frees up for student2
        mockMvc.perform(put("/api/enrolments/" + enrolment1Id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "Withdrawn",
                                  "attendancePercentage": 85.50,
                                  "remarks": "Moved to weekend cohort"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Withdrawn"));

        mockMvc.perform(get("/api/batches/" + batchId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enrolledCount").value(0))
                .andExpect(jsonPath("$.remainingSeats").value(1));

        createAndExtractId("/api/enrolments", """
                {
                  "studentId": %d,
                  "batchId": %d,
                  "status": "Enrolled",
                  "attendancePercentage": 90.00
                }
                """.formatted(student2Id.longValue(), batchId.longValue()), "$.enrolmentId");

        // TC-07: Delete protection (409) and clean deactivation/cancellation
        mockMvc.perform(delete("/api/courses/" + courseId)).andExpect(status().isConflict());
        mockMvc.perform(delete("/api/trainers/" + trainer2Id)).andExpect(status().isConflict());
        mockMvc.perform(delete("/api/batches/" + batchId)).andExpect(status().isConflict());
        mockMvc.perform(delete("/api/students/" + student2Id)).andExpect(status().isConflict());

        // Unreferenced trainer1 can be hard-deleted cleanly (204)
        mockMvc.perform(delete("/api/trainers/" + trainerId)).andExpect(status().isNoContent());

        // Referenced batch & course can be cancelled / deactivated via PUT
        mockMvc.perform(put("/api/courses/" + courseId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "courseCode": "TEST-JFS-1",
                                  "title": "Java Full Stack Bootcamp",
                                  "category": "Software Engineering",
                                  "durationHours": 120,
                                  "fee": 25000.00,
                                  "description": "Archived",
                                  "active": false
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Dashboard summary reflects counts accurately
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.runningBatches").value(1))
                .andExpect(jsonPath("$.activeEnrolments").value(1))
                .andExpect(jsonPath("$.totalStudents").value(2));

        // TC-08: Invalid input validation -> 400 Bad Request with fieldErrors
        mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "studentCode": "",
                                  "fullName": "A",
                                  "email": "not-an-email",
                                  "phone": "123",
                                  "qualification": "",
                                  "registrationDate": null,
                                  "status": "Unknown"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.phone").exists());

        mockMvc.perform(post("/api/batches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "batchCode": "BATCH-BAD-DATES",
                                  "courseId": %d,
                                  "trainerId": %d,
                                  "startDate": "2027-03-10",
                                  "endDate": "2027-03-01",
                                  "mode": "Classroom",
                                  "capacity": 10,
                                  "status": "Scheduled"
                                }
                                """.formatted(courseId.longValue(), trainer2Id.longValue())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.endDate").exists());

        mockMvc.perform(put("/api/enrolments/" + enrolment1Id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "Withdrawn",
                                  "attendancePercentage": 105.00
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.attendancePercentage").exists());
    }

    private Number createAndExtractId(String url, String payload, String jsonPathExpr) throws Exception {
        MvcResult result = mockMvc.perform(post(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), jsonPathExpr);
    }
}
