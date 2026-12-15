package com.institute.portal.repository;

import com.institute.portal.entity.Trainer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TrainerRepository extends JpaRepository<Trainer, Long> {
    boolean existsByTrainerCodeIgnoreCase(String trainerCode);
    boolean existsByTrainerCodeIgnoreCaseAndTrainerIdNot(String trainerCode, Long trainerId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndTrainerIdNot(String email, Long trainerId);
    long countByActiveTrue();
    List<Trainer> findAllByOrderByTrainerIdDesc();
}
