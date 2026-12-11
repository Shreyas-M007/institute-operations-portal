package com.institute.portal.service;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.institute.portal.entity.Student;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.DuplicateResourceException;
import com.institute.portal.exception.InvalidDataException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.repository.StudentRepository;

@Service
public class StudentServiceImpl implements StudentService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[0-9]{10,15}$");
    private static final Set<String> ALLOWED_STATUSES = Set.of("Active", "Inactive");

    private final StudentRepository studentRepository;
    private final EnrolmentRepository enrolmentRepository;

    public StudentServiceImpl(StudentRepository studentRepository, EnrolmentRepository enrolmentRepository) {
        this.studentRepository = studentRepository;
        this.enrolmentRepository = enrolmentRepository;
    }

    @Override
    @Transactional
    public Student addStudent(Student student) {
        if (student == null) {
            throw new InvalidDataException("Student cannot be null");
        }
        validateStudent(student);
        String code = student.getStudentCode().trim();
        String email = student.getEmail().trim();
        if (studentRepository.existsByStudentCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Student code '" + code + "' already exists.");
        }
        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Student email '" + email + "' is already registered.");
        }

        student.setStudentId(null);
        normalizeFields(student, code, email);
        Student saved = studentRepository.save(student);
        saved.setEnrolmentCount(0L);
        return saved;
    }

    @Override
    @Transactional
    public List<Student> addMultipleStudents(List<Student> students) {
        if (students == null || students.isEmpty()) {
            throw new InvalidDataException("Student list cannot be empty");
        }
        Set<String> seenCodes = new HashSet<>();
        Set<String> seenEmails = new HashSet<>();
        for (Student student : students) {
            if (student == null) {
                throw new InvalidDataException("Student item cannot be null");
            }
            validateStudent(student);
            String code = student.getStudentCode().trim();
            String email = student.getEmail().trim();
            if (!seenCodes.add(code.toLowerCase(Locale.ROOT)) || studentRepository.existsByStudentCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Student code '" + code + "' already exists.");
            }
            if (!seenEmails.add(email.toLowerCase(Locale.ROOT)) || studentRepository.existsByEmailIgnoreCase(email)) {
                throw new DuplicateResourceException("Student email '" + email + "' is already registered.");
            }
            student.setStudentId(null);
            normalizeFields(student, code, email);
        }
        List<Student> saved = studentRepository.saveAll(students);
        saved.forEach(s -> s.setEnrolmentCount(0L));
        return saved;
    }

    @Override
    public List<Student> getAllStudents(String search, String status) {
        Map<Long, Long> enrolmentCounts = loadEnrolmentCounts();
        String q = normalizeQuery(search);
        String statusFilter = normalizeQuery(status);
        List<Student> students = studentRepository.findAllByOrderByStudentIdDesc().stream()
                .filter(s -> statusFilter == null || s.getStatus().equalsIgnoreCase(statusFilter))
                .filter(s -> q == null
                        || s.getStudentCode().toLowerCase(Locale.ROOT).contains(q)
                        || s.getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || s.getEmail().toLowerCase(Locale.ROOT).contains(q)
                        || s.getQualification().toLowerCase(Locale.ROOT).contains(q))
                .toList();
        students.forEach(s -> s.setEnrolmentCount(enrolmentCounts.getOrDefault(s.getStudentId(), 0L)));
        return students;
    }

    @Override
    public List<Student> getStudentsByStatus(String status) {
        if (status == null || status.trim().isEmpty()) {
            throw new InvalidDataException("Status cannot be blank");
        }
        Map<Long, Long> enrolmentCounts = loadEnrolmentCounts();
        List<Student> students = studentRepository.findByStatusIgnoreCase(status.trim());
        students.forEach(s -> s.setEnrolmentCount(enrolmentCounts.getOrDefault(s.getStudentId(), 0L)));
        return students;
    }

    @Override
    public Student getStudentById(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
        student.setEnrolmentCount(enrolmentRepository.countByStudentId(id));
        return student;
    }

    @Override
    @Transactional
    public Student updateStudent(Long id, Student updated) {
        if (updated == null) {
            throw new InvalidDataException("Updated student data cannot be null");
        }
        Student existing = getStudentById(id);
        validateStudent(updated);
        String code = updated.getStudentCode().trim();
        String email = updated.getEmail().trim();
        if (studentRepository.existsByStudentCodeIgnoreCaseAndStudentIdNot(code, id)) {
            throw new DuplicateResourceException("Student code '" + code + "' already exists.");
        }
        if (studentRepository.existsByEmailIgnoreCaseAndStudentIdNot(email, id)) {
            throw new DuplicateResourceException("Student email '" + email + "' is already registered.");
        }

        existing.setStudentCode(code);
        existing.setFullName(updated.getFullName().trim());
        existing.setEmail(email);
        existing.setPhone(updated.getPhone().trim());
        existing.setQualification(updated.getQualification().trim());
        existing.setRegistrationDate(updated.getRegistrationDate());
        existing.setStatus(updated.getStatus().trim());

        Student saved = studentRepository.save(existing);
        saved.setEnrolmentCount(enrolmentRepository.countByStudentId(id));
        return saved;
    }

    @Override
    @Transactional
    public String deleteStudent(Long id) {
        Student existing = getStudentById(id);
        long linkedEnrolments = enrolmentRepository.countByStudentId(id);
        if (linkedEnrolments > 0) {
            throw new BusinessRuleException(
                    "Cannot delete student '" + existing.getStudentCode() + "' because " + linkedEnrolments
                            + " enrolment record(s) exist. Set student status to Inactive instead."
            );
        }
        studentRepository.deleteById(id);
        return "Deleted student with id: " + id;
    }

    private void validateStudent(Student student) {
        String code = student.getStudentCode() == null ? "" : student.getStudentCode().trim();
        if (code.length() < 3 || code.length() > 20) {
            throw new InvalidDataException("Student code must be between 3 and 20 characters");
        }
        String name = student.getFullName() == null ? "" : student.getFullName().trim();
        if (name.length() < 2 || name.length() > 120) {
            throw new InvalidDataException("Student full name must be between 2 and 120 characters");
        }
        String email = student.getEmail() == null ? "" : student.getEmail().trim();
        if (!EMAIL_PATTERN.matcher(email).matches() || email.length() > 120) {
            throw new InvalidDataException("Please enter a valid student email address");
        }
        String phone = student.getPhone() == null ? "" : student.getPhone().trim();
        if (!PHONE_PATTERN.matcher(phone).matches()) {
            throw new InvalidDataException("Phone must contain 10 to 15 digits");
        }
        String qualification = student.getQualification() == null ? "" : student.getQualification().trim();
        if (qualification.isEmpty() || qualification.length() > 100) {
            throw new InvalidDataException("Qualification cannot be blank");
        }
        if (student.getRegistrationDate() == null) {
            throw new InvalidDataException("Registration date is required");
        }
        String status = student.getStatus() == null ? "" : student.getStatus().trim();
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new InvalidDataException("Student status must be Active or Inactive");
        }
    }

    private void normalizeFields(Student student, String code, String email) {
        student.setStudentCode(code);
        student.setFullName(student.getFullName().trim());
        student.setEmail(email);
        student.setPhone(student.getPhone().trim());
        student.setQualification(student.getQualification().trim());
        student.setStatus(student.getStatus().trim());
    }

    private Map<Long, Long> loadEnrolmentCounts() {
        Map<Long, Long> enrolmentCounts = new HashMap<>();
        for (Object[] row : enrolmentRepository.countGroupedByStudent()) {
            enrolmentCounts.put((Long) row[0], (Long) row[1]);
        }
        return enrolmentCounts;
    }

    private String normalizeQuery(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
