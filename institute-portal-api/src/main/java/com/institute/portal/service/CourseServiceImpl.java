package com.institute.portal.service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.institute.portal.entity.Course;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.DuplicateResourceException;
import com.institute.portal.exception.InvalidDataException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.CourseRepository;

@Service
public class CourseServiceImpl implements CourseService {

    private final CourseRepository courseRepository;
    private final BatchRepository batchRepository;

    public CourseServiceImpl(CourseRepository courseRepository, BatchRepository batchRepository) {
        this.courseRepository = courseRepository;
        this.batchRepository = batchRepository;
    }

    @Override
    @Transactional
    public Course addCourse(Course course) {
        if (course == null) {
            throw new InvalidDataException("Course cannot be null");
        }
        validateCourse(course);
        String code = course.getCourseCode().trim();
        if (courseRepository.existsByCourseCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Course code '" + code + "' already exists.");
        }
        course.setCourseId(null);
        normalizeFields(course, code);
        Course saved = courseRepository.save(course);
        saved.setBatchCount(0L);
        return saved;
    }

    @Override
    @Transactional
    public List<Course> addMultipleCourses(List<Course> courses) {
        if (courses == null || courses.isEmpty()) {
            throw new InvalidDataException("Course list cannot be empty");
        }
        Set<String> seenCodes = new HashSet<>();
        for (Course course : courses) {
            if (course == null) {
                throw new InvalidDataException("Course item cannot be null");
            }
            validateCourse(course);
            String code = course.getCourseCode().trim();
            if (!seenCodes.add(code.toLowerCase(Locale.ROOT)) || courseRepository.existsByCourseCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Course code '" + code + "' already exists.");
            }
            course.setCourseId(null);
            normalizeFields(course, code);
        }
        List<Course> saved = courseRepository.saveAll(courses);
        saved.forEach(c -> c.setBatchCount(0L));
        return saved;
    }

    @Override
    public List<Course> getAllCourses(String search, Boolean active) {
        Map<Long, Long> batchCounts = loadBatchCounts();
        String q = normalizeQuery(search);
        List<Course> courses = courseRepository.findAllByOrderByCourseIdDesc().stream()
                .filter(c -> active == null || c.isActive() == active)
                .filter(c -> q == null
                        || c.getCourseCode().toLowerCase(Locale.ROOT).contains(q)
                        || c.getTitle().toLowerCase(Locale.ROOT).contains(q)
                        || c.getCategory().toLowerCase(Locale.ROOT).contains(q))
                .toList();
        courses.forEach(c -> c.setBatchCount(batchCounts.getOrDefault(c.getCourseId(), 0L)));
        return courses;
    }

    @Override
    public List<Course> getCoursesByCategory(String category) {
        if (category == null || category.trim().isEmpty()) {
            throw new InvalidDataException("Category cannot be blank");
        }
        Map<Long, Long> batchCounts = loadBatchCounts();
        List<Course> courses = courseRepository.findByCategoryIgnoreCase(category.trim());
        courses.forEach(c -> c.setBatchCount(batchCounts.getOrDefault(c.getCourseId(), 0L)));
        return courses;
    }

    @Override
    public Course getCourseById(Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + id));
        course.setBatchCount(batchRepository.countByCourseId(id));
        return course;
    }

    @Override
    @Transactional
    public Course updateCourse(Long id, Course updated) {
        if (updated == null) {
            throw new InvalidDataException("Updated course data cannot be null");
        }
        Course existing = getCourseById(id);
        validateCourse(updated);
        String code = updated.getCourseCode().trim();
        if (courseRepository.existsByCourseCodeIgnoreCaseAndCourseIdNot(code, id)) {
            throw new DuplicateResourceException("Course code '" + code + "' already exists.");
        }
        existing.setCourseCode(code);
        existing.setTitle(updated.getTitle().trim());
        existing.setCategory(updated.getCategory().trim());
        existing.setDurationHours(updated.getDurationHours());
        existing.setFee(updated.getFee());
        existing.setDescription(updated.getDescription() == null ? null : updated.getDescription().trim());
        existing.setActive(updated.isActive());

        Course saved = courseRepository.save(existing);
        saved.setBatchCount(batchRepository.countByCourseId(id));
        return saved;
    }

    @Override
    @Transactional
    public String deleteCourse(Long id) {
        Course existing = getCourseById(id);
        long linkedBatches = batchRepository.countByCourseId(id);
        if (linkedBatches > 0) {
            throw new BusinessRuleException(
                    "Cannot delete course '" + existing.getCourseCode() + "' because " + linkedBatches
                            + " batch(es) reference it. Deactivate the course instead (set active = false)."
            );
        }
        courseRepository.deleteById(id);
        return "Deleted course with id: " + id;
    }

    private void validateCourse(Course course) {
        String code = course.getCourseCode() == null ? "" : course.getCourseCode().trim();
        if (code.length() < 3 || code.length() > 20) {
            throw new InvalidDataException("Course code must be between 3 and 20 characters");
        }
        String title = course.getTitle() == null ? "" : course.getTitle().trim();
        if (title.length() < 3 || title.length() > 150) {
            throw new InvalidDataException("Course title must be between 3 and 150 characters");
        }
        String category = course.getCategory() == null ? "" : course.getCategory().trim();
        if (category.isEmpty() || category.length() > 80) {
            throw new InvalidDataException("Course category is required and must not exceed 80 characters");
        }
        if (course.getDurationHours() == null || course.getDurationHours() <= 0) {
            throw new InvalidDataException("Duration hours must be greater than 0");
        }
        if (course.getFee() == null || course.getFee().compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidDataException("Course fee must be zero or positive");
        }
    }

    private void normalizeFields(Course course, String code) {
        course.setCourseCode(code);
        course.setTitle(course.getTitle().trim());
        course.setCategory(course.getCategory().trim());
        course.setDescription(course.getDescription() == null ? null : course.getDescription().trim());
    }

    private Map<Long, Long> loadBatchCounts() {
        Map<Long, Long> batchCounts = new HashMap<>();
        for (Object[] row : batchRepository.countGroupedByCourse()) {
            batchCounts.put((Long) row[0], (Long) row[1]);
        }
        return batchCounts;
    }

    private String normalizeQuery(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return search.trim().toLowerCase(Locale.ROOT);
    }
}
