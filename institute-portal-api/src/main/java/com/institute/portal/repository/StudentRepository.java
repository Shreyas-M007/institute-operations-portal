package com.institute.portal.repository;

import com.institute.portal.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Long> {
    boolean existsByStudentCodeIgnoreCase(String studentCode);
    boolean existsByStudentCodeIgnoreCaseAndStudentIdNot(String studentCode, Long studentId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndStudentIdNot(String email, Long studentId);
    long countByStatusIgnoreCase(String status);
    List<Student> findAllByOrderByStudentIdDesc();
    List<Student> findByStatusIgnoreCase(String status);
}
