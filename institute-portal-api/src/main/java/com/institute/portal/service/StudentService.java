package com.institute.portal.service;

import java.util.List;

import com.institute.portal.entity.Student;

public interface StudentService {
    Student addStudent(Student student);
    List<Student> addMultipleStudents(List<Student> students);
    List<Student> getAllStudents(String search, String status);
    List<Student> getStudentsByStatus(String status);
    Student getStudentById(Long id);
    Student updateStudent(Long id, Student updated);
    String deleteStudent(Long id);
}
