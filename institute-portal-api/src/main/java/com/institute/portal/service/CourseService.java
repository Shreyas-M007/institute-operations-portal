package com.institute.portal.service;

import java.util.List;

import com.institute.portal.entity.Course;

public interface CourseService {
    Course addCourse(Course course);
    List<Course> addMultipleCourses(List<Course> courses);
    List<Course> getAllCourses(String search, Boolean active);
    List<Course> getCoursesByCategory(String category);
    Course getCourseById(Long id);
    Course updateCourse(Long id, Course updated);
    String deleteCourse(Long id);
}
