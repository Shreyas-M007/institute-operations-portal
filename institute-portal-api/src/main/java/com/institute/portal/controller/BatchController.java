package com.institute.portal.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.institute.portal.entity.Batch;
import com.institute.portal.entity.Enrolment;
import com.institute.portal.service.BatchService;
import com.institute.portal.service.EnrolmentService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/batches")
public class BatchController {

    private final BatchService batchService;
    private final EnrolmentService enrolmentService;

    public BatchController(BatchService batchService, EnrolmentService enrolmentService) {
        this.batchService = batchService;
        this.enrolmentService = enrolmentService;
    }

    // POST /api/batches -> Add single batch
    @PostMapping
    public ResponseEntity<Batch> addBatch(@RequestBody Batch batch) {
        Batch created = batchService.addBatch(batch);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    // POST /api/batches/bulk -> Add multiple batches
    @PostMapping("/bulk")
    public ResponseEntity<List<Batch>> addMultipleBatches(@RequestBody List<Batch> batches) {
        List<Batch> createdList = batchService.addMultipleBatches(batches);
        return new ResponseEntity<>(createdList, HttpStatus.CREATED);
    }

    // GET /api/batches -> Get all batches
    @GetMapping
    public ResponseEntity<List<Batch>> getAllBatches(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long trainerId
    ) {
        return ResponseEntity.ok(batchService.getAllBatches(search, status, courseId, trainerId));
    }

    // GET /api/batches/{id} -> Get batch by ID
    @GetMapping("/{id}")
    public ResponseEntity<Batch> getBatchById(@PathVariable Long id) {
        return ResponseEntity.ok(batchService.getBatchById(id));
    }

    // GET /api/batches/{id}/roster -> Get batch roster
    @GetMapping("/{id}/roster")
    public ResponseEntity<List<Enrolment>> getBatchRoster(@PathVariable Long id) {
        batchService.getBatchById(id);
        return ResponseEntity.ok(enrolmentService.getEnrolmentsByBatchId(id));
    }

    // GET /api/batches/status/{status} -> Filter batches by status
    @GetMapping("/status/{status}")
    public ResponseEntity<List<Batch>> getBatchesByStatus(@PathVariable String status) {
        return ResponseEntity.ok(batchService.getBatchesByStatus(status));
    }

    // PUT /api/batches/{id} -> Update batch
    @PutMapping("/{id}")
    public ResponseEntity<Batch> updateBatch(@PathVariable Long id, @RequestBody Batch updated) {
        return ResponseEntity.ok(batchService.updateBatch(id, updated));
    }

    // DELETE /api/batches/{id} -> Delete batch
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteBatch(@PathVariable Long id) {
        return ResponseEntity.ok(batchService.deleteBatch(id));
    }
}
