package com.institute.portal.service;

import java.util.HashMap;
import java.util.HashSet;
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
import com.institute.portal.entity.Trainer;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.DuplicateResourceException;
import com.institute.portal.exception.InvalidDataException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.CourseRepository;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.repository.TrainerRepository;

@Service
public class BatchServiceImpl implements BatchService {

    private static final Set<String> ALLOWED_MODES = Set.of("Classroom", "Online", "Hybrid");
    private static final Set<String> ALLOWED_STATUSES = Set.of("Scheduled", "Running", "Completed", "Cancelled");

    private final BatchRepository batchRepository;
    private final CourseRepository courseRepository;
    private final TrainerRepository trainerRepository;
    private final EnrolmentRepository enrolmentRepository;

    public BatchServiceImpl(
            BatchRepository batchRepository,
            CourseRepository courseRepository,
            TrainerRepository trainerRepository,
            EnrolmentRepository enrolmentRepository
    ) {
        this.batchRepository = batchRepository;
        this.courseRepository = courseRepository;
        this.trainerRepository = trainerRepository;
        this.enrolmentRepository = enrolmentRepository;
    }

    @Override
    @Transactional
    public Batch addBatch(Batch batch) {
        validateBatch(batch);
        String code = batch.getBatchCode().trim();
        if (batchRepository.existsByBatchCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Batch code '" + code + "' already exists.");
        }

        Course course = courseRepository.findById(batch.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + batch.getCourseId()));
        if (!course.isActive()) {
            throw new BusinessRuleException("Cannot schedule a batch for inactive course '" + course.getCourseCode() + "'.");
        }
        Trainer trainer = trainerRepository.findById(batch.getTrainerId())
                .orElseThrow(() -> new ResourceNotFoundException("Trainer not found with id: " + batch.getTrainerId()));
        if (!trainer.isActive()) {
            throw new BusinessRuleException("Cannot assign inactive trainer '" + trainer.getTrainerCode() + "' to a new batch.");
        }

        batch.setBatchId(null);
        normalizeFields(batch, code);
        Batch saved = batchRepository.save(batch);
        populateDetails(saved, course, trainer, 0L, 0L);
        return saved;
    }

    @Override
    @Transactional
    public List<Batch> addMultipleBatches(List<Batch> batches) {
        if (batches == null || batches.isEmpty()) {
            throw new InvalidDataException("Batch list cannot be empty");
        }
        Set<String> seenCodes = new HashSet<>();
        for (Batch batch : batches) {
            validateBatch(batch);
            String code = batch.getBatchCode().trim();
            if (!seenCodes.add(code.toLowerCase(Locale.ROOT)) || batchRepository.existsByBatchCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Batch code '" + code + "' already exists.");
            }
            Course course = courseRepository.findById(batch.getCourseId())
                    .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + batch.getCourseId()));
            if (!course.isActive()) {
                throw new BusinessRuleException("Cannot schedule a batch for inactive course '" + course.getCourseCode() + "'.");
            }
            Trainer trainer = trainerRepository.findById(batch.getTrainerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Trainer not found with id: " + batch.getTrainerId()));
            if (!trainer.isActive()) {
                throw new BusinessRuleException("Cannot assign inactive trainer '" + trainer.getTrainerCode() + "' to a new batch.");
            }
            batch.setBatchId(null);
            normalizeFields(batch, code);
        }

        return enrichBatches(batchRepository.saveAll(batches));
    }

    @Override
    public List<Batch> getAllBatches(String search, String status, Long courseId, Long trainerId) {
        List<Batch> all = enrichBatches(batchRepository.findAllByOrderByStartDateDescBatchIdDesc());
        String q = normalizeQuery(search);
        String statusFilter = normalizeQuery(status);

        return all.stream()
                .filter(b -> courseId == null || b.getCourseId().equals(courseId))
                .filter(b -> trainerId == null || b.getTrainerId().equals(trainerId))
                .filter(b -> statusFilter == null || b.getStatus().equalsIgnoreCase(statusFilter))
                .filter(b -> q == null
                        || b.getBatchCode().toLowerCase(Locale.ROOT).contains(q)
                        || (b.getCourseTitle() != null && b.getCourseTitle().toLowerCase(Locale.ROOT).contains(q))
                        || (b.getCourseCode() != null && b.getCourseCode().toLowerCase(Locale.ROOT).contains(q))
                        || (b.getTrainerName() != null && b.getTrainerName().toLowerCase(Locale.ROOT).contains(q)))
                .toList();
    }

    @Override
    public List<Batch> getBatchesByStatus(String status) {
        if (status == null || status.trim().isEmpty()) {
            throw new InvalidDataException("Batch status cannot be blank");
        }
        return enrichBatches(batchRepository.findByStatusIgnoreCaseOrderByStartDateDescBatchIdDesc(status.trim()));
    }

    @Override
    public Batch getBatchById(Long id) {
        Batch batch = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));
        Course course = courseRepository.findById(batch.getCourseId()).orElse(null);
        Trainer trainer = trainerRepository.findById(batch.getTrainerId()).orElse(null);
        long enrolled = enrolmentRepository.countByBatchIdAndStatus(id, "Enrolled");
        long waitlisted = enrolmentRepository.countByBatchIdAndStatus(id, "Waitlisted");
        populateDetails(batch, course, trainer, enrolled, waitlisted);
        return batch;
    }

    @Override
    @Transactional
    public Batch updateBatch(Long id, Batch updated) {
        validateBatch(updated);
        Batch existing = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));

        String code = updated.getBatchCode().trim();
        if (batchRepository.existsByBatchCodeIgnoreCaseAndBatchIdNot(code, id)) {
            throw new DuplicateResourceException("Batch code '" + code + "' already exists.");
        }

        Course course = courseRepository.findById(updated.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + updated.getCourseId()));
        if (!existing.getCourseId().equals(course.getCourseId()) && !course.isActive()) {
            throw new BusinessRuleException("Cannot reassign batch to inactive course '" + course.getCourseCode() + "'.");
        }

        Trainer trainer = trainerRepository.findById(updated.getTrainerId())
                .orElseThrow(() -> new ResourceNotFoundException("Trainer not found with id: " + updated.getTrainerId()));
        if (!existing.getTrainerId().equals(trainer.getTrainerId()) && !trainer.isActive()) {
            throw new BusinessRuleException("Cannot reassign batch to inactive trainer '" + trainer.getTrainerCode() + "'.");
        }

        long enrolled = enrolmentRepository.countByBatchIdAndStatus(id, "Enrolled");
        if (updated.getCapacity() < enrolled) {
            throw new BusinessRuleException(
                    "Cannot reduce batch capacity to " + updated.getCapacity()
                            + " because " + enrolled + " student(s) are currently enrolled."
            );
        }

        existing.setBatchCode(code);
        existing.setCourseId(updated.getCourseId());
        existing.setTrainerId(updated.getTrainerId());
        existing.setStartDate(updated.getStartDate());
        existing.setEndDate(updated.getEndDate());
        existing.setMode(updated.getMode().trim());
        existing.setCapacity(updated.getCapacity());
        existing.setStatus(updated.getStatus().trim());

        Batch saved = batchRepository.save(existing);
        long waitlisted = enrolmentRepository.countByBatchIdAndStatus(id, "Waitlisted");
        populateDetails(saved, course, trainer, enrolled, waitlisted);
        return saved;
    }

    @Override
    @Transactional
    public String deleteBatch(Long id) {
        Batch existing = batchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Batch not found with id: " + id));
        long enrolmentCount = enrolmentRepository.countByBatchId(id);
        if (enrolmentCount > 0) {
            throw new BusinessRuleException(
                    "Cannot delete batch '" + existing.getBatchCode() + "' because " + enrolmentCount
                            + " enrolment(s) exist. Cancel the batch instead (set status = 'Cancelled')."
            );
        }
        batchRepository.deleteById(id);
        return "Deleted batch with id: " + id;
    }

    @Override
    public List<Batch> enrichBatches(List<Batch> batches) {
        if (batches.isEmpty()) {
            return batches;
        }
        Map<Long, Course> coursesById = courseRepository.findAll().stream()
                .collect(Collectors.toMap(Course::getCourseId, Function.identity()));
        Map<Long, Trainer> trainersById = trainerRepository.findAll().stream()
                .collect(Collectors.toMap(Trainer::getTrainerId, Function.identity()));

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

        for (Batch b : batches) {
            populateDetails(
                    b,
                    coursesById.get(b.getCourseId()),
                    trainersById.get(b.getTrainerId()),
                    enrolledCounts.getOrDefault(b.getBatchId(), 0L),
                    waitlistedCounts.getOrDefault(b.getBatchId(), 0L)
            );
        }
        return batches;
    }

    private void validateBatch(Batch batch) {
        if (batch == null) {
            throw new InvalidDataException("Batch cannot be null");
        }
        String code = batch.getBatchCode() == null ? "" : batch.getBatchCode().trim();
        if (code.length() < 3 || code.length() > 25) {
            throw new InvalidDataException("Batch code must be between 3 and 25 characters");
        }
        if (batch.getCourseId() == null) {
            throw new InvalidDataException("Course is required");
        }
        if (batch.getTrainerId() == null) {
            throw new InvalidDataException("Trainer is required");
        }
        if (batch.getStartDate() == null || batch.getEndDate() == null) {
            throw new InvalidDataException("Start date and end date are required");
        }
        if (batch.getEndDate().isBefore(batch.getStartDate())) {
            throw new InvalidDataException("End date must be on or after start date");
        }
        String mode = batch.getMode() == null ? "" : batch.getMode().trim();
        if (!ALLOWED_MODES.contains(mode)) {
            throw new InvalidDataException("Mode must be Classroom, Online, or Hybrid");
        }
        if (batch.getCapacity() == null || batch.getCapacity() < 1) {
            throw new InvalidDataException("Capacity must be at least 1");
        }
        String status = batch.getStatus() == null ? "" : batch.getStatus().trim();
        if (!ALLOWED_STATUSES.contains(status)) {
            throw new InvalidDataException("Status must be Scheduled, Running, Completed, or Cancelled");
        }
    }

    private void normalizeFields(Batch batch, String code) {
        batch.setBatchCode(code);
        batch.setMode(batch.getMode().trim());
        batch.setStatus(batch.getStatus().trim());
    }

    private void populateDetails(Batch b, Course course, Trainer trainer, long enrolled, long waitlisted) {
        if (course != null) {
            b.setCourseCode(course.getCourseCode());
            b.setCourseTitle(course.getTitle());
        }
        if (trainer != null) {
            b.setTrainerCode(trainer.getTrainerCode());
            b.setTrainerName(trainer.getFullName());
        }
        b.setEnrolledCount(enrolled);
        b.setWaitlistedCount(waitlisted);
        b.setRemainingSeats(Math.max(0L, b.getCapacity() - enrolled));
    }

    private String normalizeQuery(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
