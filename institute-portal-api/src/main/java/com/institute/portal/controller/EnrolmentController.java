package com.institute.portal.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.institute.portal.entity.Enrolment;
import com.institute.portal.service.EnrolmentService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/enrolments")
public class EnrolmentController {

    private final EnrolmentService enrolmentService;

    public EnrolmentController(EnrolmentService enrolmentService) {
        this.enrolmentService = enrolmentService;
    }

    // POST /api/enrolments -> Add single enrolment
    @PostMapping
    public ResponseEntity<Enrolment> addEnrolment(@RequestBody Enrolment enrolment) {
        Enrolment created = enrolmentService.addEnrolment(enrolment);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    // POST /api/enrolments/bulk -> Add multiple enrolments
    @PostMapping("/bulk")
    public ResponseEntity<List<Enrolment>> addMultipleEnrolments(@RequestBody List<Enrolment> enrolments) {
        List<Enrolment> createdList = enrolmentService.addMultipleEnrolments(enrolments);
        return new ResponseEntity<>(createdList, HttpStatus.CREATED);
    }

    // GET /api/enrolments -> Get all enrolments
    @GetMapping
    public ResponseEntity<List<Enrolment>> getAllEnrolments(
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(enrolmentService.getAllEnrolments(batchId, studentId, status));
    }

    // GET /api/enrolments/{id} -> Get enrolment by ID
    @GetMapping("/{id}")
    public ResponseEntity<Enrolment> getEnrolmentById(@PathVariable Long id) {
        return ResponseEntity.ok(enrolmentService.getEnrolmentById(id));
    }

    // GET /api/enrolments/batch/{batchId} -> Get enrolments by batch
    @GetMapping("/batch/{batchId}")
    public ResponseEntity<List<Enrolment>> getEnrolmentsByBatchId(@PathVariable Long batchId) {
        return ResponseEntity.ok(enrolmentService.getEnrolmentsByBatchId(batchId));
    }

    // GET /api/enrolments/student/{studentId} -> Get enrolments by student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<List<Enrolment>> getEnrolmentsByStudentId(@PathVariable Long studentId) {
        return ResponseEntity.ok(enrolmentService.getEnrolmentsByStudentId(studentId));
    }

    // PUT /api/enrolments/{id} -> Update enrolment
    @PutMapping("/{id}")
    public ResponseEntity<Enrolment> updateEnrolment(@PathVariable Long id, @RequestBody Enrolment updated) {
        return ResponseEntity.ok(enrolmentService.updateEnrolment(id, updated));
    }

    // PATCH /api/enrolments/{id}/withdraw -> Withdraw an enrolment
    @PatchMapping("/{id}/withdraw")
    public ResponseEntity<Enrolment> withdrawEnrolment(
            @PathVariable Long id,
            @RequestParam(required = false) String remarks
    ) {
        return ResponseEntity.ok(enrolmentService.withdrawEnrolment(id, remarks));
    }

    // DELETE /api/enrolments/{id} -> Delete enrolment
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteEnrolment(@PathVariable Long id) {
        return ResponseEntity.ok(enrolmentService.deleteEnrolment(id));
    }
}
