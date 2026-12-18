package com.institute.portal.service;

import java.util.List;

import com.institute.portal.entity.Enrolment;

public interface EnrolmentService {
    Enrolment addEnrolment(Enrolment enrolment);
    List<Enrolment> addMultipleEnrolments(List<Enrolment> enrolments);
    List<Enrolment> getAllEnrolments(Long batchId, Long studentId, String status);
    List<Enrolment> getEnrolmentsByBatchId(Long batchId);
    List<Enrolment> getEnrolmentsByStudentId(Long studentId);
    Enrolment getEnrolmentById(Long id);
    Enrolment updateEnrolment(Long id, Enrolment updated);
    Enrolment withdrawEnrolment(Long id, String remarks);
    String deleteEnrolment(Long id);
}
