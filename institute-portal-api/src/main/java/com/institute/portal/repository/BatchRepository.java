package com.institute.portal.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.institute.portal.entity.Batch;

import jakarta.persistence.LockModeType;

public interface BatchRepository extends JpaRepository<Batch, Long> {
    boolean existsByBatchCodeIgnoreCase(String batchCode);
    boolean existsByBatchCodeIgnoreCaseAndBatchIdNot(String batchCode, Long batchId);
    long countByCourseId(Long courseId);
    long countByTrainerId(Long trainerId);
    long countByStatusIgnoreCase(String status);
    List<Batch> findAllByOrderByStartDateDescBatchIdDesc();
    List<Batch> findByStatusIgnoreCaseOrderByStartDateDescBatchIdDesc(String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Batch b WHERE b.batchId = :id")
    Optional<Batch> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT b.courseId, COUNT(b) FROM Batch b GROUP BY b.courseId")
    List<Object[]> countGroupedByCourse();

    @Query("SELECT b.trainerId, COUNT(b) FROM Batch b GROUP BY b.trainerId")
    List<Object[]> countGroupedByTrainer();
}
