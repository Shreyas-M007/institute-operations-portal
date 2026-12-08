package com.institute.portal.repository;

import com.institute.portal.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    boolean existsByCourseCodeIgnoreCase(String courseCode);
    boolean existsByCourseCodeIgnoreCaseAndCourseIdNot(String courseCode, Long courseId);
    long countByActiveTrue();
    List<Course> findAllByOrderByCourseIdDesc();
    List<Course> findByCategoryIgnoreCase(String category);
}
