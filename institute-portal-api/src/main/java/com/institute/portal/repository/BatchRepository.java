package com.institute.portal.repository;

import com.institute.portal.entity.Batch;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    boolean existsByBatchCodeIgnoreCase(String batchCode);
    boolean existsByBatchCodeIgnoreCaseAndBatchIdNot(String batchCode, Long batchId);
    long countByCourseCourseId(Long courseId);
    long countByTrainerTrainerId(Long trainerId);
    long countByStatusIgnoreCase(String status);

    @EntityGraph(attributePaths = {"course", "trainer"})
    List<Batch> findAllByOrderByStartDateDescBatchIdDesc();

    @EntityGraph(attributePaths = {"course", "trainer"})
    Optional<Batch> findWithDetailsByBatchId(Long batchId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Batch b WHERE b.batchId = :id")
    Optional<Batch> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT b.course.courseId, COUNT(b) FROM Batch b GROUP BY b.course.courseId")
    List<Object[]> countGroupedByCourse();

    @Query("SELECT b.trainer.trainerId, COUNT(b) FROM Batch b GROUP BY b.trainer.trainerId")
    List<Object[]> countGroupedByTrainer();
}
