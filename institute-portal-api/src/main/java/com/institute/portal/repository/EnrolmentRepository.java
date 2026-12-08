package com.institute.portal.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.institute.portal.entity.Enrolment;

public interface EnrolmentRepository extends JpaRepository<Enrolment, Long> {
    long countByBatchIdAndStatus(Long batchId, String status);
    long countByBatchId(Long batchId);
    long countByStudentId(Long studentId);
    long countByStatus(String status);

    boolean existsByStudentIdAndBatchIdAndStatusIn(Long studentId, Long batchId, Collection<String> statuses);

    boolean existsByStudentIdAndBatchIdAndStatusInAndEnrolmentIdNot(
            Long studentId, Long batchId, Collection<String> statuses, Long enrolmentId);

    List<Enrolment> findAllByOrderByEnrolmentIdDesc();
    List<Enrolment> findByBatchIdOrderByEnrolmentIdDesc(Long batchId);
    List<Enrolment> findByStudentIdOrderByEnrolmentIdDesc(Long studentId);

    @Query("SELECT e.batchId, e.status, COUNT(e) FROM Enrolment e GROUP BY e.batchId, e.status")
    List<Object[]> countGroupedByBatchAndStatus();

    @Query("SELECT e.studentId, COUNT(e) FROM Enrolment e GROUP BY e.studentId")
    List<Object[]> countGroupedByStudent();
}
