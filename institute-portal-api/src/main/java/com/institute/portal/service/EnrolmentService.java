package com.institute.portal.service;

import com.institute.portal.dto.EnrolmentRequest;
import com.institute.portal.dto.EnrolmentResponse;
import com.institute.portal.dto.EnrolmentUpdateRequest;
import com.institute.portal.entity.Batch;
import com.institute.portal.entity.Enrolment;
import com.institute.portal.entity.Student;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.EnrolmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class EnrolmentService {

    private static final List<String> ACTIVE_ENROLMENT_STATUSES = List.of("Enrolled", "Waitlisted");

    private final EnrolmentRepository enrolmentRepository;
    private final BatchRepository batchRepository;
    private final StudentService studentService;

    public EnrolmentService(
            EnrolmentRepository enrolmentRepository,
            BatchRepository batchRepository,
            StudentService studentService
    ) {
        this.enrolmentRepository = enrolmentRepository;
        this.batchRepository = batchRepository;
        this.studentService = studentService;
    }

    public List<EnrolmentResponse> findAll(Long batchId, Long studentId, String status) {
        List<Enrolment> base;
        if (batchId != null) {
            base = enrolmentRepository.findByBatchBatchIdOrderByEnrolmentIdDesc(batchId);
        } else if (studentId != null) {
            base = enrolmentRepository.findByStudentStudentIdOrderByEnrolmentIdDesc(studentId);
        } else {
            base = enrolmentRepository.findAllByOrderByEnrolmentIdDesc();
        }

        String statusFilter = status == null || status.isBlank() ? null : status.trim().toLowerCase(Locale.ROOT);
        return base.stream()
                .filter(e -> statusFilter == null || e.getStatus().toLowerCase(Locale.ROOT).equals(statusFilter))
                .map(this::toResponse)
                .toList();
    }

    public EnrolmentResponse findById(Long id) {
        Enrolment enrolment = enrolmentRepository.findWithDetailsByEnrolmentId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrolment not found with id: " + id));
        return toResponse(enrolment);
    }

    @Transactional
    public EnrolmentResponse create(EnrolmentRequest request) {
        Batch batch = batchRepository.findByIdForUpdate(request.batchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + request.batchId()));
        Student student = studentService.getEntity(request.studentId());

        String status = (request.status() == null || request.status().isBlank())
                ? "Enrolled"
                : request.status().trim();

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
            if (enrolmentRepository.existsByStudentStudentIdAndBatchBatchIdAndStatusIn(
                    student.getStudentId(), batch.getBatchId(), ACTIVE_ENROLMENT_STATUSES)) {
                throw new BusinessRuleException(
                        "Student " + student.getStudentCode() + " (" + student.getFullName()
                                + ") already holds an active enrolment in batch " + batch.getBatchCode() + "."
                );
            }
        }

        if ("Enrolled".equals(status)) {
            enforceCapacity(batch);
        }

        Enrolment enrolment = new Enrolment();
        enrolment.setStudent(student);
        enrolment.setBatch(batch);
        enrolment.setEnrolmentDate(request.enrolmentDate() != null ? request.enrolmentDate() : LocalDate.now());
        enrolment.setStatus(status);
        enrolment.setAttendancePercentage(
                request.attendancePercentage() != null ? request.attendancePercentage() : BigDecimal.ZERO
        );
        enrolment.setRemarks(request.remarks() == null ? null : request.remarks().trim());

        Enrolment saved = enrolmentRepository.save(enrolment);
        return toResponse(saved);
    }

    @Transactional
    public EnrolmentResponse update(Long id, EnrolmentUpdateRequest request) {
        Enrolment enrolment = enrolmentRepository.findWithDetailsByEnrolmentId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrolment not found with id: " + id));

        if (request.studentId() != null && !request.studentId().equals(enrolment.getStudent().getStudentId())) {
            throw new BusinessRuleException("Cannot reassign an existing enrolment to a different student.");
        }
        if (request.batchId() != null && !request.batchId().equals(enrolment.getBatch().getBatchId())) {
            throw new BusinessRuleException("Cannot move an existing enrolment to a different batch.");
        }

        Batch batch = batchRepository.findByIdForUpdate(enrolment.getBatch().getBatchId())
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + enrolment.getBatch().getBatchId()));

        String oldStatus = enrolment.getStatus();
        String newStatus = request.status().trim();

        if (ACTIVE_ENROLMENT_STATUSES.contains(newStatus) && !ACTIVE_ENROLMENT_STATUSES.contains(oldStatus)) {
            if ("Cancelled".equalsIgnoreCase(batch.getStatus())) {
                throw new BusinessRuleException(
                        "Cannot activate enrolment because batch '" + batch.getBatchCode() + "' is Cancelled."
                );
            }
            if (enrolmentRepository.existsByStudentStudentIdAndBatchBatchIdAndStatusInAndEnrolmentIdNot(
                    enrolment.getStudent().getStudentId(), batch.getBatchId(), ACTIVE_ENROLMENT_STATUSES, id)) {
                throw new BusinessRuleException(
                        "Student " + enrolment.getStudent().getStudentCode()
                                + " already holds another active enrolment in batch " + batch.getBatchCode() + "."
                );
            }
        }

        if (!"Enrolled".equals(oldStatus) && "Enrolled".equals(newStatus)) {
            enforceCapacity(batch);
        }

        if (request.enrolmentDate() != null) {
            enrolment.setEnrolmentDate(request.enrolmentDate());
        }
        enrolment.setStatus(newStatus);
        enrolment.setAttendancePercentage(request.attendancePercentage());
        enrolment.setRemarks(request.remarks() == null ? null : request.remarks().trim());

        Enrolment saved = enrolmentRepository.save(enrolment);
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Enrolment enrolment = enrolmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enrolment not found with id: " + id));
        enrolmentRepository.delete(enrolment);
    }

    private void enforceCapacity(Batch batch) {
        long activeCount = enrolmentRepository.countByBatchBatchIdAndStatus(batch.getBatchId(), "Enrolled");
        if (activeCount >= batch.getCapacity()) {
            throw new BusinessRuleException(
                    "Batch " + batch.getBatchCode() + " has reached maximum capacity ("
                            + activeCount + "/" + batch.getCapacity() + "). Enrolment rejected."
            );
        }
    }

    private EnrolmentResponse toResponse(Enrolment e) {
        return new EnrolmentResponse(
                e.getEnrolmentId(),
                e.getStudent().getStudentId(),
                e.getStudent().getStudentCode(),
                e.getStudent().getFullName(),
                e.getStudent().getEmail(),
                e.getBatch().getBatchId(),
                e.getBatch().getBatchCode(),
                e.getBatch().getCourse().getTitle(),
                e.getEnrolmentDate(),
                e.getStatus(),
                e.getAttendancePercentage(),
                e.getRemarks()
        );
    }
}
