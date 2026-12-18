package com.institute.portal.service;

import com.institute.portal.dto.StudentRequest;
import com.institute.portal.dto.StudentResponse;
import com.institute.portal.entity.Student;

import java.util.List;

public interface StudentService {

    List<StudentResponse> findAll(String search, String status);

    StudentResponse findById(Long id);

    StudentResponse create(StudentRequest request);

    StudentResponse update(Long id, StudentRequest request);

    void delete(Long id);

    Student getEntity(Long id);
}
