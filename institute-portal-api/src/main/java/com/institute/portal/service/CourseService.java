package com.institute.portal.service;

import com.institute.portal.dto.CourseRequest;
import com.institute.portal.dto.CourseResponse;
import com.institute.portal.entity.Course;

import java.util.List;

public interface CourseService {

    List<CourseResponse> findAll(String search, Boolean active);

    CourseResponse findById(Long id);

    CourseResponse create(CourseRequest request);

    CourseResponse update(Long id, CourseRequest request);

    void delete(Long id);

    Course getEntity(Long id);
}
