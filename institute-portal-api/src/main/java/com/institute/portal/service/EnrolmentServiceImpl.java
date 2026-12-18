package com.institute.portal.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.institute.portal.entity.Batch;
import com.institute.portal.entity.Course;
import com.institute.portal.entity.Enrolment;
import com.institute.portal.entity.Student;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.DuplicateResourceException;
import com.institute.portal.exception.InvalidDataException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.CourseRepository;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.repository.StudentRepository;

@Service
public class EnrolmentServiceImpl implements EnrolmentService {

    private static final List<String> ACTIVE_ENROLMENT_STATUSES = List.of("Enrolled", "Waitlisted");
    private static final Set<String> ALLOWED_STATUSES = Set.of("Enrolled", "Waitlisted", "Completed", "Withdrawn");
    private static final BigDecimal HUNDRED = new BigDecimal("100.00");

    private final EnrolmentRepository enrolmentRepository;
    private final BatchRepository batchRepository;
    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;

    public EnrolmentServiceImpl(
            EnrolmentRepository enrolmentRepository,
            BatchRepository batchRepository,
            StudentRepository studentRepository,
            CourseRepository courseRepository
    ) {
        this.enrolmentRepository = enrolmentRepository;
        this.batchRepository = batchRepository;
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
    }

    @Override
    @Transactional
    public Enrolment addEnrolment(Enrolment enrolment) {
        validateNewEnrolment(enrolment);
        Batch batch = batchRepository.findByIdForUpdate(enrolment.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + enrolment.getBatchId()));
        Student student = studentRepository.findById(enrolment.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + enrolment.getStudentId()));

        String status = (enrolment.getStatus() == null || enrolment.getStatus().isBlank())
                ? "Enrolled"
                : enrolment.getStatus().trim();

        if (ACTIVE_ENROLMENT_STATUSES.contains(status)) {
            if ("Cancelled".equalsIgnoreCase(batch.getStatus()) || "Completed".equalsIgnoreCase(batch.getStatus())) {
                throw new BusinessRuleException(
                        "Cannot enrol into batch '" + batch.getBatchCode() + "' because its status is " + batch.getStatus() + "."
                );
            }
            if (!"Active".equalsIgnoreCase(student.getStatus())) {
                throw new BusinessRuleException(
                        "Cannot enrol student '" + student.getStudentCode() + "' because student status is " + student.getStatus() + "."
                );
            }
            if (enrolmentRepository.existsByStudentIdAndBatchIdAndStatusIn(
                    student.getStudentId(), batch.getBatchId(), ACTIVE_ENROLMENT_STATUSES)) {
                throw new DuplicateResourceException(
                        "Student " + student.getStudentCode() + " (" + student.getFullName()
                                + ") already holds an active enrolment in batch " + batch.getBatchCode() + "."
                );
            }
        }

        if ("Enrolled".equals(status)) {
            enforceCapacity(batch);
        }

        enrolment.setEnrolmentId(null);
        enrolment.setEnrolmentDate(enrolment.getEnrolmentDate() != null ? enrolment.getEnrolmentDate() : LocalDate.now());
        enrolment.setStatus(status);
        enrolment.setAttendancePercentage(
                enrolment.getAttendancePercentage() != null ? enrolment.getAttendancePercentage() : BigDecimal.ZERO
        );
        enrolment.setRemarks(enrolment.getRemarks() == null ? null : enrolment.getRemarks().trim());

        Enrolment saved = enrolmentRepository.save(enrolment);
        Course course = courseRepository.findById(batch.getCourseId()).orElse(null);
        populateDetails(saved, student, batch, course);
        return saved;
    }

    @Override
    @Transactional
    public List<Enrolment> addMultipleEnrolments(List<Enrolment> enrolments) {
        if (enrolments == null || enrolments.isEmpty()) {
            throw new InvalidDataException("Enrolment list cannot be empty");
        }
        List<Enrolment> createdList = new ArrayList<>();
        for (Enrolment enrolment : enrolments) {
            createdList.add(addEnrolment(enrolment));
        }
        return createdList;
    }

    @Override
    public List<Enrolment> getAllEnrolments(Long batchId, Long studentId, String status) {
        List<Enrolment> base;
        if (batchId != null) {
            base = enrolmentRepository.findByBatchIdOrderByEnrolmentIdDesc(batchId);
        } else if (studentId != null) {
            base = enrolmentRepository.findByStudentIdOrderByEnrolmentIdDesc(studentId);
        } else {
            base = enrolmentRepository.findAllByOrderByEnrolmentIdDesc();
        }

        String statusFilter = status == null || status.isBlank() ? null : status.trim().toLowerCase(Locale.ROOT);
        List<Enrolment> filtered = base.stream()
                .filter(e -> statusFilter == null || e.getStatus().toLowerCase(Locale.ROOT).equals(statusFilter))
                .toList();
        return enrichEnrolments(filtered);
    }

    @Override
    public List<Enrolment> getEnrolmentsByBatchId(Long batchId) {
        return getAllEnrolments(batchId, null, null);
    }

    @Override
    public List<Enrolment> getEnrolmentsByStudentId(Long studentId) {
        return getAllEnrolments(null, studentId, null);
    }

    @Override
    public Enrolment getEnrolmentById(Long id) {
        Enrolment enrolment = enrolmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrolment not found with id: " + id));
        Student student = studentRepository.findById(enrolment.getStudentId()).orElse(null);
        Batch batch = batchRepository.findById(enrolment.getBatchId()).orElse(null);
        Course course = batch == null ? null : courseRepository.findById(batch.getCourseId()).orElse(null);
        populateDetails(enrolment, student, batch, course);
        return enrolment;
    }

    @Override
    @Transactional
    public Enrolment updateEnrolment(Long id, Enrolment updated) {
        if (updated == null) {
            throw new InvalidDataException("Updated enrolment data cannot be null");
        }
        Enrolment existing = enrolmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrolment not found with id: " + id));

        if (updated.getStudentId() != null && !updated.getStudentId().equals(existing.getStudentId())) {
            throw new BusinessRuleException("Cannot reassign an existing enrolment to a different student.");
        }
        if (updated.getBatchId() != null && !updated.getBatchId().equals(existing.getBatchId())) {
            throw new BusinessRuleException("Cannot move an existing enrolment to a different batch.");
        }

        validateUpdateEnrolment(updated);

        Batch batch = batchRepository.findByIdForUpdate(existing.getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + existing.getBatchId()));
        Student student = studentRepository.findById(existing.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + existing.getStudentId()));

        String oldStatus = existing.getStatus();
        String newStatus = updated.getStatus().trim();

        if (ACTIVE_ENROLMENT_STATUSES.contains(newStatus) && !ACTIVE_ENROLMENT_STATUSES.contains(oldStatus)) {
            if ("Cancelled".equalsIgnoreCase(batch.getStatus())) {
                throw new BusinessRuleException(
                        "Cannot activate enrolment because batch '" + batch.getBatchCode() + "' is Cancelled."
                );
            }
            if (enrolmentRepository.existsByStudentIdAndBatchIdAndStatusInAndEnrolmentIdNot(
                    existing.getStudentId(), batch.getBatchId(), ACTIVE_ENROLMENT_STATUSES, id)) {
                throw new DuplicateResourceException(
                        "Student " + student.getStudentCode()
                                + " already holds another active enrolment in batch " + batch.getBatchCode() + "."
                );
            }
        }

        if (!"Enrolled".equals(oldStatus) && "Enrolled".equals(newStatus)) {
            enforceCapacity(batch);
        }

        if (updated.getEnrolmentDate() != null) {
            existing.setEnrolmentDate(updated.getEnrolmentDate());
        }
        existing.setStatus(newStatus);
        existing.setAttendancePercentage(updated.getAttendancePercentage());
        existing.setRemarks(updated.getRemarks() == null ? null : updated.getRemarks().trim());

        Enrolment saved = enrolmentRepository.save(existing);
        Course course = courseRepository.findById(batch.getCourseId()).orElse(null);
        populateDetails(saved, student, batch, course);
        return saved;
    }

    @Override
    @Transactional
    public Enrolment withdrawEnrolment(Long id, String remarks) {
        if (remarks != null && remarks.trim().length() > 255) {
            throw new InvalidDataException("Remarks must not exceed 255 characters");
        }
        Enrolment enrolment = enrolmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrolment not found with id: " + id));
        enrolment.setStatus("Withdrawn");
        if (remarks != null && !remarks.isBlank()) {
            enrolment.setRemarks(remarks.trim());
        }
        Enrolment saved = enrolmentRepository.save(enrolment);
        Student student = studentRepository.findById(saved.getStudentId()).orElse(null);
        Batch batch = batchRepository.findById(saved.getBatchId()).orElse(null);
        Course course = batch == null ? null : courseRepository.findById(batch.getCourseId()).orElse(null);
        populateDetails(saved, student, batch, course);
        return saved;
    }

    @Override
    @Transactional
    public String deleteEnrolment(Long id) {
        if (!enrolmentRepository.existsById(id)) {
            throw new ResourceNotFoundException("Enrolment not found with id: " + id);
        }
        enrolmentRepository.deleteById(id);
        return "Deleted enrolment with id: " + id;
    }

    private void validateNewEnrolment(Enrolment enrolment) {
        if (enrolment == null) {
            throw new InvalidDataException("Enrolment cannot be null");
        }
        if (enrolment.getStudentId() == null) {
            throw new InvalidDataException("Student is required");
        }
        if (enrolment.getBatchId() == null) {
            throw new InvalidDataException("Batch is required");
        }
        if (enrolment.getStatus() != null && !enrolment.getStatus().isBlank()
                && !ALLOWED_STATUSES.contains(enrolment.getStatus().trim())) {
            throw new InvalidDataException("Status must be Enrolled, Waitlisted, Completed, or Withdrawn");
        }
        if (enrolment.getAttendancePercentage() != null && isInvalidAttendance(enrolment.getAttendancePercentage())) {
            throw new InvalidDataException("Attendance percentage must be between 0 and 100");
        }
        if (enrolment.getRemarks() != null && enrolment.getRemarks().trim().length() > 255) {
            throw new InvalidDataException("Remarks must not exceed 255 characters");
        }
    }

    private void validateUpdateEnrolment(Enrolment updated) {
        String status = updated.getStatus() == null ? "" : updated.getStatus().trim();
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new InvalidDataException("Status must be Enrolled, Waitlisted, Completed, or Withdrawn");
        }
        if (updated.getAttendancePercentage() == null || isInvalidAttendance(updated.getAttendancePercentage())) {
            throw new InvalidDataException("Attendance percentage must be between 0 and 100");
        }
        if (updated.getRemarks() != null && updated.getRemarks().trim().length() > 255) {
            throw new InvalidDataException("Remarks must not exceed 255 characters");
        }
    }

    private boolean isInvalidAttendance(BigDecimal attendance) {
        return attendance.compareTo(BigDecimal.ZERO) < 0 || attendance.compareTo(HUNDRED) > 0;
    }

    private void enforceCapacity(Batch batch) {
        long activeCount = enrolmentRepository.countByBatchIdAndStatus(batch.getBatchId(), "Enrolled");
        if (activeCount >= batch.getCapacity()) {
            throw new BusinessRuleException(
                    "Batch " + batch.getBatchCode() + " has reached maximum capacity ("
                            + activeCount + "/" + batch.getCapacity() + "). Enrolment rejected."
            );
        }
    }

    private List<Enrolment> enrichEnrolments(List<Enrolment> enrolments) {
        if (enrolments.isEmpty()) {
            return enrolments;
        }
        Map<Long, Student> studentsById = studentRepository.findAll().stream()
                .collect(Collectors.toMap(Student::getStudentId, Function.identity()));
        Map<Long, Batch> batchesById = batchRepository.findAll().stream()
                .collect(Collectors.toMap(Batch::getBatchId, Function.identity()));
        Map<Long, Course> coursesById = courseRepository.findAll().stream()
                .collect(Collectors.toMap(Course::getCourseId, Function.identity()));

        for (Enrolment e : enrolments) {
            Batch batch = batchesById.get(e.getBatchId());
            Course course = batch == null ? null : coursesById.get(batch.getCourseId());
            populateDetails(e, studentsById.get(e.getStudentId()), batch, course);
        }
        return enrolments;
    }

    private void populateDetails(Enrolment e, Student student, Batch batch, Course course) {
        if (student != null) {
            e.setStudentCode(student.getStudentCode());
            e.setStudentName(student.getFullName());
            e.setStudentEmail(student.getEmail());
        }
        if (batch != null) {
            e.setBatchCode(batch.getBatchCode());
        }
        if (course != null) {
            e.setCourseTitle(course.getTitle());
        }
    }
}
