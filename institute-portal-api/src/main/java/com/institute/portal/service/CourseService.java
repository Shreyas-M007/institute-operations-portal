package com.institute.portal.service;

import com.institute.portal.dto.CourseRequest;
import com.institute.portal.dto.CourseResponse;
import com.institute.portal.entity.Course;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.CourseRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class CourseService {

    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;

    public CourseService(CourseRepository courseRepository, BatchRepository batchRepository) {
        this.courseRepository = courseRepository;
        this.batchRepository = batchRepository;
    }

    public List<CourseResponse> findAll(String search, Boolean active) {
        Map<Long, Long> batchCounts = new HashMap<>();
        for (Object[] row : batchRepository.countGroupedByCourse()) {
            batchCounts.put((Long) row[0], (Long) row[1]);
        }

        String q = normalizeQuery(search);
        return courseRepository.findAllByOrderByCourseIdDesc().stream()
                .filter(c -> active == null || c.isActive() == active)
                .filter(c -> q == null
                        || c.getCourseCode().toLowerCase(Locale.ROOT).contains(q)
                        || c.getTitle().toLowerCase(Locale.ROOT).contains(q)
                        || c.getCategory().toLowerCase(Locale.ROOT).contains(q))
                .map(c -> toResponse(c, batchCounts.getOrDefault(c.getCourseId(), 0L)))
                .toList();
    }

    public CourseResponse findById(Long id) {
        Course course = getEntity(id);
        long batchCount = batchRepository.countByCourseCourseId(id);
        return toResponse(course, batchCount);
    }

    @Transactional
    public CourseResponse create(CourseRequest request) {
        String code = request.courseCode().trim();
        if (courseRepository.existsByCourseCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Course code '" + code + "' already exists.");
        }

        Course course = new Course();
        applyFields(course, request, code);
        course.setActive(request.active() == null || request.active());
        Course saved = courseRepository.save(course);
        return toResponse(saved, 0L);
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest request) {
        Course course = getEntity(id);
        String code = request.courseCode().trim();
        if (courseRepository.existsByCourseCodeIgnoreCaseAndCourseIdNot(code, id)) {
            throw new BusinessRuleException("Course code '" + code + "' already exists.");
        }

        applyFields(course, request, code);
        if (request.active() != null) {
            course.setActive(request.active());
        }
        Course saved = courseRepository.save(course);
        return toResponse(saved, batchRepository.countByCourseCourseId(id));
    }

    @Transactional
    public void delete(Long id) {
        Course course = getEntity(id);
        long linkedBatches = batchRepository.countByCourseCourseId(id);
        if (linkedBatches > 0) {
            throw new BusinessRuleException(
                    "Cannot delete course '" + course.getCourseCode() + "' because " + linkedBatches
                            + " batch(es) reference it. Deactivate the course instead (set active = false)."
            );
        }
        courseRepository.delete(course);
    }

    public Course getEntity(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
    }

    private void applyFields(Course course, CourseRequest request, String code) {
        course.setCourseCode(code);
        course.setTitle(request.title().trim());
        course.setCategory(request.category().trim());
        course.setDurationHours(request.durationHours());
        course.setFee(request.fee());
        course.setDescription(request.description() == null ? null : request.description().trim());
    }

    private CourseResponse toResponse(Course c, long batchCount) {
        return new CourseResponse(
                c.getCourseId(),
                c.getCourseCode(),
                c.getTitle(),
                c.getCategory(),
                c.getDurationHours(),
                c.getFee(),
                c.getDescription(),
                c.isActive(),
                batchCount
        );
    }

    private String normalizeQuery(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return search.trim().toLowerCase(Locale.ROOT);
    }
}
