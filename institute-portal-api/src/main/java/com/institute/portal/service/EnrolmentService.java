package com.institute.portal.service;

import com.institute.portal.dto.EnrolmentRequest;
import com.institute.portal.dto.EnrolmentResponse;
import com.institute.portal.dto.EnrolmentUpdateRequest;

import java.util.List;

public interface EnrolmentService {

    List<EnrolmentResponse> findAll(Long batchId, Long studentId, String status);

    EnrolmentResponse findById(Long id);

    EnrolmentResponse create(EnrolmentRequest request);

    EnrolmentResponse update(Long id, EnrolmentUpdateRequest request);

    EnrolmentResponse withdraw(Long id, String remarks);

    void delete(Long id);
}
