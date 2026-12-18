package com.institute.portal.service;

import com.institute.portal.dto.BatchRequest;
import com.institute.portal.dto.BatchResponse;
import com.institute.portal.entity.Batch;

import java.util.List;

public interface BatchService {

    List<BatchResponse> findAll(String search, String status, Long courseId, Long trainerId);

    List<BatchResponse> toResponses(List<Batch> batches);

    BatchResponse findById(Long id);

    BatchResponse create(BatchRequest request);

    BatchResponse update(Long id, BatchRequest request);

    void delete(Long id);
}
