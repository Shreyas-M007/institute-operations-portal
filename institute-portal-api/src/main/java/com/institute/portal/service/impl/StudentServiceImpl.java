package com.institute.portal.service.impl;

import com.institute.portal.dto.StudentRequest;
import com.institute.portal.dto.StudentResponse;
import com.institute.portal.entity.Student;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.repository.StudentRepository;
import com.institute.portal.service.StudentService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final EnrolmentRepository enrolmentRepository;

    public StudentServiceImpl(StudentRepository studentRepository, EnrolmentRepository enrolmentRepository) {
        this.studentRepository = studentRepository;
        this.enrolmentRepository = enrolmentRepository;
    }

    @Override
    public List<StudentResponse> findAll(String search, String status) {
        Map<Long, Long> enrolmentCounts = new HashMap<>();
        for (Object[] row : enrolmentRepository.countGroupedByStudent()) {
            enrolmentCounts.put((Long) row[0], (Long) row[1]);
        }

        String q = normalizeQuery(search);
        String statusFilter = normalizeQuery(status);
        return studentRepository.findAllByOrderByStudentIdDesc().stream()
                .filter(s -> statusFilter == null || s.getStatus().equalsIgnoreCase(statusFilter))
                .filter(s -> q == null
                        || s.getStudentCode().toLowerCase(Locale.ROOT).contains(q)
                        || s.getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || s.getEmail().toLowerCase(Locale.ROOT).contains(q)
                        || s.getQualification().toLowerCase(Locale.ROOT).contains(q))
                .map(s -> toResponse(s, enrolmentCounts.getOrDefault(s.getStudentId(), 0L)))
                .toList();
    }

    @Override
    public StudentResponse findById(Long id) {
        Student student = getEntity(id);
        return toResponse(student, enrolmentRepository.countByStudentStudentId(id));
    }

    @Override
    @Transactional
    public StudentResponse create(StudentRequest request) {
        String code = request.studentCode().trim();
        String email = request.email().trim();
        if (studentRepository.existsByStudentCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Student code '" + code + "' already exists.");
        }
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Student email '" + email + "' is already registered.");
        }

        Student student = new Student();
        applyFields(student, request, code, email);
        Student saved = studentRepository.save(student);
        return toResponse(saved, 0L);
    }

    @Override
    @Transactional
    public StudentResponse update(Long id, StudentRequest request) {
        Student student = getEntity(id);
        String code = request.studentCode().trim();
        String email = request.email().trim();
        if (studentRepository.existsByStudentCodeIgnoreCaseAndStudentIdNot(code, id)) {
            throw new BusinessRuleException("Student code '" + code + "' already exists.");
        }
        if (studentRepository.existsByEmailIgnoreCaseAndStudentIdNot(email, id)) {
            throw new BusinessRuleException("Student email '" + email + "' is already registered.");
        }

        applyFields(student, request, code, email);
        Student saved = studentRepository.save(student);
        return toResponse(saved, enrolmentRepository.countByStudentStudentId(id));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Student student = getEntity(id);
        long linkedEnrolments = enrolmentRepository.countByStudentStudentId(id);
        if (linkedEnrolments > 0) {
            throw new BusinessRuleException(
                    "Cannot delete student '" + student.getStudentCode() + "' because " + linkedEnrolments
                            + " enrolment record(s) exist. Set student status to Inactive instead."
            );
        }
        studentRepository.delete(student);
    }

    @Override
    public Student getEntity(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
    }

    private void applyFields(Student student, StudentRequest request, String code, String email) {
        student.setStudentCode(code);
        student.setFullName(request.fullName().trim());
        student.setEmail(email);
        student.setPhone(request.phone().trim());
        student.setQualification(request.qualification().trim());
        student.setRegistrationDate(request.registrationDate());
        student.setStatus(request.status().trim());
    }

    private StudentResponse toResponse(Student s, long enrolmentCount) {
        return new StudentResponse(
                s.getStudentId(),
                s.getStudentCode(),
                s.getFullName(),
                s.getEmail(),
                s.getPhone(),
                s.getQualification(),
                s.getRegistrationDate(),
                s.getStatus(),
                enrolmentCount
        );
    }

    private String normalizeQuery(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
