package com.institute.portal.controller;

import com.institute.portal.dto.EnrolmentRequest;
import com.institute.portal.dto.EnrolmentResponse;
import com.institute.portal.dto.EnrolmentUpdateRequest;
import com.institute.portal.service.EnrolmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/enrolments")
public class EnrolmentController {

    private final EnrolmentService enrolmentService;

    public EnrolmentController(EnrolmentService enrolmentService) {
        this.enrolmentService = enrolmentService;
    }

    @GetMapping
    public List<EnrolmentResponse> list(
            @RequestParam(required = false) Long batchId,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) String status
    ) {
        return enrolmentService.findAll(batchId, studentId, status);
    }

    @GetMapping("/{id}")
    public EnrolmentResponse getById(@PathVariable Long id) {
        return enrolmentService.findById(id);
    }

    @PostMapping
    public ResponseEntity<EnrolmentResponse> create(@Valid @RequestBody EnrolmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(enrolmentService.create(request));
    }

    @PutMapping("/{id}")
    public EnrolmentResponse update(@PathVariable Long id, @Valid @RequestBody EnrolmentUpdateRequest request) {
        return enrolmentService.update(id, request);
    }

    @PatchMapping("/{id}/withdraw")
    public EnrolmentResponse withdraw(
            @PathVariable Long id,
            @RequestParam(required = false) String remarks
    ) {
        return enrolmentService.withdraw(id, remarks);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        enrolmentService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
