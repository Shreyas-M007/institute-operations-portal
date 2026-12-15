package com.institute.portal.repository;

import com.institute.portal.entity.Enrolment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface EnrolmentRepository extends JpaRepository<Enrolment, Long> {
    long countByBatchBatchIdAndStatus(Long batchId, String status);
    long countByBatchBatchId(Long batchId);
    long countByStudentStudentId(Long studentId);
    long countByStatus(String status);

    boolean existsByStudentStudentIdAndBatchBatchIdAndStatusIn(
            Long studentId, Long batchId, Collection<String> statuses);

    boolean existsByStudentStudentIdAndBatchBatchIdAndStatusInAndEnrolmentIdNot(
            Long studentId, Long batchId, Collection<String> statuses, Long enrolmentId);

    @EntityGraph(attributePaths = {"student", "batch", "batch.course"})
    List<Enrolment> findAllByOrderByEnrolmentIdDesc();

    @EntityGraph(attributePaths = {"student", "batch", "batch.course"})
    List<Enrolment> findByBatchBatchIdOrderByEnrolmentIdDesc(Long batchId);

    @EntityGraph(attributePaths = {"student", "batch", "batch.course"})
    List<Enrolment> findByStudentStudentIdOrderByEnrolmentIdDesc(Long studentId);

    @EntityGraph(attributePaths = {"student", "batch", "batch.course"})
    Optional<Enrolment> findWithDetailsByEnrolmentId(Long enrolmentId);

    @Query("SELECT e.batch.batchId, e.status, COUNT(e) FROM Enrolment e GROUP BY e.batch.batchId, e.status")
    List<Object[]> countGroupedByBatchAndStatus();

    @Query("SELECT e.student.studentId, COUNT(e) FROM Enrolment e GROUP BY e.student.studentId")
    List<Object[]> countGroupedByStudent();
}
