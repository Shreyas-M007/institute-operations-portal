package com.institute.portal.service.impl;

import com.institute.portal.dto.BatchRequest;
import com.institute.portal.dto.BatchResponse;
import com.institute.portal.entity.Batch;
import com.institute.portal.entity.Course;
import com.institute.portal.entity.Trainer;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.FieldValidationException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.service.BatchService;
import com.institute.portal.service.CourseService;
import com.institute.portal.service.TrainerService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class BatchServiceImpl implements BatchService {

    private final BatchRepository batchRepository;
    private final EnrolmentRepository enrolmentRepository;
    private final CourseService courseService;
    private final TrainerService trainerService;

    public BatchServiceImpl(
            BatchRepository batchRepository,
            EnrolmentRepository enrolmentRepository,
            CourseService courseService,
            TrainerService trainerService
    ) {
        this.batchRepository = batchRepository;
        this.enrolmentRepository = enrolmentRepository;
        this.courseService = courseService;
        this.trainerService = trainerService;
    }

    @Override
    public List<BatchResponse> findAll(String search, String status, Long courseId, Long trainerId) {
        String q = normalizeQuery(search);
        String statusFilter = normalizeQuery(status);

        List<Batch> filtered = batchRepository.findAllByOrderByStartDateDescBatchIdDesc().stream()
                .filter(b -> courseId == null || b.getCourse().getCourseId().equals(courseId))
                .filter(b -> trainerId == null || b.getTrainer().getTrainerId().equals(trainerId))
                .filter(b -> statusFilter == null || b.getStatus().equalsIgnoreCase(statusFilter))
                .filter(b -> q == null
                        || b.getBatchCode().toLowerCase(Locale.ROOT).contains(q)
                        || b.getCourse().getTitle().toLowerCase(Locale.ROOT).contains(q)
                        || b.getCourse().getCourseCode().toLowerCase(Locale.ROOT).contains(q)
                        || b.getTrainer().getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || b.getTrainer().getTrainerCode().toLowerCase(Locale.ROOT).contains(q))
                .toList();

        return toResponses(filtered);
    }

    @Override
    public List<BatchResponse> toResponses(List<Batch> batches) {
        Map<Long, Long> enrolledCounts = new HashMap<>();
        Map<Long, Long> waitlistedCounts = new HashMap<>();
        for (Object[] row : enrolmentRepository.countGroupedByBatchAndStatus()) {
            Long batchId = (Long) row[0];
            String rowStatus = (String) row[1];
            Long count = (Long) row[2];
            if ("Enrolled".equalsIgnoreCase(rowStatus)) {
                enrolledCounts.put(batchId, count);
            } else if ("Waitlisted".equalsIgnoreCase(rowStatus)) {
                waitlistedCounts.put(batchId, count);
            }
        }

        return batches.stream()
                .map(b -> toResponse(
                        b,
                        enrolledCounts.getOrDefault(b.getBatchId(), 0L),
                        waitlistedCounts.getOrDefault(b.getBatchId(), 0L)
                ))
                .toList();
    }

    @Override
    public BatchResponse findById(Long id) {
        Batch batch = batchRepository.findWithDetailsByBatchId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));
        long enrolled = enrolmentRepository.countByBatchBatchIdAndStatus(id, "Enrolled");
        long waitlisted = enrolmentRepository.countByBatchBatchIdAndStatus(id, "Waitlisted");
        return toResponse(batch, enrolled, waitlisted);
    }

    @Override
    @Transactional
    public BatchResponse create(BatchRequest request) {
        validateDateRange(request);
        String code = request.batchCode().trim();
        if (batchRepository.existsByBatchCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Batch code '" + code + "' already exists.");
        }

        Course course = courseService.getEntity(request.courseId());
        if (!course.isActive()) {
            throw new BusinessRuleException(
                    "Cannot schedule a batch for inactive course '" + course.getCourseCode() + "'."
            );
        }
        Trainer trainer = trainerService.getEntity(request.trainerId());
        if (!trainer.isActive()) {
            throw new BusinessRuleException(
                    "Cannot assign inactive trainer '" + trainer.getTrainerCode() + "' to a new batch."
            );
        }

        Batch batch = new Batch();
        applyFields(batch, request, code, course, trainer);
        Batch saved = batchRepository.save(batch);
        return toResponse(saved, 0L, 0L);
    }

    @Override
    @Transactional
    public BatchResponse update(Long id, BatchRequest request) {
        validateDateRange(request);
        Batch batch = batchRepository.findWithDetailsByBatchId(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));

        String code = request.batchCode().trim();
        if (batchRepository.existsByBatchCodeIgnoreCaseAndBatchIdNot(code, id)) {
            throw new BusinessRuleException("Batch code '" + code + "' already exists.");
        }

        Course course = courseService.getEntity(request.courseId());
        if (!batch.getCourse().getCourseId().equals(course.getCourseId()) && !course.isActive()) {
            throw new BusinessRuleException(
                    "Cannot reassign batch to inactive course '" + course.getCourseCode() + "'."
            );
        }
        Trainer trainer = trainerService.getEntity(request.trainerId());
        if (!batch.getTrainer().getTrainerId().equals(trainer.getTrainerId()) && !trainer.isActive()) {
            throw new BusinessRuleException(
                    "Cannot reassign batch to inactive trainer '" + trainer.getTrainerCode() + "'."
            );
        }

        long enrolled = enrolmentRepository.countByBatchBatchIdAndStatus(id, "Enrolled");
        if (request.capacity() < enrolled) {
            throw new BusinessRuleException(
                    "Cannot reduce batch capacity to " + request.capacity()
                            + " because " + enrolled + " student(s) are currently enrolled."
            );
        }

        applyFields(batch, request, code, course, trainer);
        Batch saved = batchRepository.save(batch);
        long waitlisted = enrolmentRepository.countByBatchBatchIdAndStatus(id, "Waitlisted");
        return toResponse(saved, enrolled, waitlisted);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));
        long enrolmentCount = enrolmentRepository.countByBatchBatchId(id);
        if (enrolmentCount > 0) {
            throw new BusinessRuleException(
                    "Cannot delete batch '" + batch.getBatchCode() + "' because " + enrolmentCount
                            + " enrolment(s) exist. Cancel the batch instead (set status = 'Cancelled')."
            );
        }
        batchRepository.delete(batch);
    }

    private void validateDateRange(BatchRequest request) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new FieldValidationException(
                    "Validation failed for one or more fields.",
                    Map.of("endDate", "End date must be on or after start date")
            );
        }
    }

    private void applyFields(Batch batch, BatchRequest request, String code, Course course, Trainer trainer) {
        batch.setBatchCode(code);
        batch.setCourse(course);
        batch.setTrainer(trainer);
        batch.setStartDate(request.startDate());
        batch.setEndDate(request.endDate());
        batch.setMode(request.mode().trim());
        batch.setCapacity(request.capacity());
        batch.setStatus(request.status().trim());
    }

    private BatchResponse toResponse(Batch b, long enrolledCount, long waitlistedCount) {
        long remaining = Math.max(0L, b.getCapacity() - enrolledCount);
        return new BatchResponse(
                b.getBatchId(),
                b.getBatchCode(),
                b.getCourse().getCourseId(),
                b.getCourse().getCourseCode(),
                b.getCourse().getTitle(),
                b.getTrainer().getTrainerId(),
                b.getTrainer().getTrainerCode(),
                b.getTrainer().getFullName(),
                b.getStartDate(),
                b.getEndDate(),
                b.getMode(),
                b.getCapacity(),
                enrolledCount,
                waitlistedCount,
                remaining,
                b.getStatus()
        );
    }

    private String normalizeQuery(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
