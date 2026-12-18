package com.institute.portal.controller;

import com.institute.portal.dto.BatchRequest;
import com.institute.portal.dto.BatchResponse;
import com.institute.portal.dto.EnrolmentResponse;
import com.institute.portal.service.BatchService;
import com.institute.portal.service.EnrolmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batches")
public class BatchController {

    private final BatchService batchService;
    private final EnrolmentService enrolmentService;

    public BatchController(BatchService batchService, EnrolmentService enrolmentService) {
        this.batchService = batchService;
        this.enrolmentService = enrolmentService;
    }

    @GetMapping
    public List<BatchResponse> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long trainerId
    ) {
        return batchService.findAll(search, status, courseId, trainerId);
    }

    @GetMapping("/{id}")
    public BatchResponse getById(@PathVariable Long id) {
        return batchService.findById(id);
    }

    @GetMapping("/{id}/roster")
    public List<EnrolmentResponse> getRoster(@PathVariable Long id) {
        batchService.findById(id);
        return enrolmentService.findAll(id, null, null);
    }

    @PostMapping
    public ResponseEntity<BatchResponse> create(@Valid @RequestBody BatchRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(batchService.create(request));
    }

    @PutMapping("/{id}")
    public BatchResponse update(@PathVariable Long id, @Valid @RequestBody BatchRequest request) {
        return batchService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        batchService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
