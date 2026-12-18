package com.institute.portal.service.impl;

import com.institute.portal.dto.TrainerRequest;
import com.institute.portal.dto.TrainerResponse;
import com.institute.portal.entity.Trainer;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.TrainerRepository;
import com.institute.portal.service.TrainerService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class TrainerServiceImpl implements TrainerService {

    private final TrainerRepository trainerRepository;
    private final BatchRepository batchRepository;

    public TrainerServiceImpl(TrainerRepository trainerRepository, BatchRepository batchRepository) {
        this.trainerRepository = trainerRepository;
        this.batchRepository = batchRepository;
    }

    @Override
    public List<TrainerResponse> findAll(String search, Boolean active) {
        Map<Long, Long> batchCounts = new HashMap<>();
        for (Object[] row : batchRepository.countGroupedByTrainer()) {
            batchCounts.put((Long) row[0], (Long) row[1]);
        }

        String q = normalizeQuery(search);
        return trainerRepository.findAllByOrderByTrainerIdDesc().stream()
                .filter(t -> active == null || t.isActive() == active)
                .filter(t -> q == null
                        || t.getTrainerCode().toLowerCase(Locale.ROOT).contains(q)
                        || t.getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || t.getEmail().toLowerCase(Locale.ROOT).contains(q)
                        || t.getExpertise().toLowerCase(Locale.ROOT).contains(q))
                .map(t -> toResponse(t, batchCounts.getOrDefault(t.getTrainerId(), 0L)))
                .toList();
    }

    @Override
    public TrainerResponse findById(Long id) {
        Trainer trainer = getEntity(id);
        return toResponse(trainer, batchRepository.countByTrainerTrainerId(id));
    }

    @Override
    @Transactional
    public TrainerResponse create(TrainerRequest request) {
        String code = request.trainerCode().trim();
        String email = request.email().trim();
        if (trainerRepository.existsByTrainerCodeIgnoreCase(code)) {
            throw new BusinessRuleException("Trainer code '" + code + "' already exists.");
        }
        if (trainerRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("Trainer email '" + email + "' is already registered.");
        }

        Trainer trainer = new Trainer();
        applyFields(trainer, request, code, email);
        trainer.setActive(request.active() == null || request.active());
        Trainer saved = trainerRepository.save(trainer);
        return toResponse(saved, 0L);
    }

    @Override
    @Transactional
    public TrainerResponse update(Long id, TrainerRequest request) {
        Trainer trainer = getEntity(id);
        String code = request.trainerCode().trim();
        String email = request.email().trim();
        if (trainerRepository.existsByTrainerCodeIgnoreCaseAndTrainerIdNot(code, id)) {
            throw new BusinessRuleException("Trainer code '" + code + "' already exists.");
        }
        if (trainerRepository.existsByEmailIgnoreCaseAndTrainerIdNot(email, id)) {
            throw new BusinessRuleException("Trainer email '" + email + "' is already registered.");
        }

        applyFields(trainer, request, code, email);
        if (request.active() != null) {
            trainer.setActive(request.active());
        }
        Trainer saved = trainerRepository.save(trainer);
        return toResponse(saved, batchRepository.countByTrainerTrainerId(id));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Trainer trainer = getEntity(id);
        long linkedBatches = batchRepository.countByTrainerTrainerId(id);
        if (linkedBatches > 0) {
            throw new BusinessRuleException(
                    "Cannot delete trainer '" + trainer.getTrainerCode() + "' because " + linkedBatches
                            + " batch(es) are assigned to them. Deactivate the trainer instead (set active = false)."
            );
        }
        trainerRepository.delete(trainer);
    }

    @Override
    public Trainer getEntity(Long id) {
        return trainerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Trainer not found with id: " + id));
    }

    private void applyFields(Trainer trainer, TrainerRequest request, String code, String email) {
        trainer.setTrainerCode(code);
        trainer.setFullName(request.fullName().trim());
        trainer.setEmail(email);
        trainer.setPhone(request.phone().trim());
        trainer.setExpertise(request.expertise().trim());
    }

    private TrainerResponse toResponse(Trainer t, long batchCount) {
        return new TrainerResponse(
                t.getTrainerId(),
                t.getTrainerCode(),
                t.getFullName(),
                t.getEmail(),
                t.getPhone(),
                t.getExpertise(),
                t.isActive(),
                batchCount
        );
    }

    private String normalizeQuery(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim().toLowerCase(Locale.ROOT);
    }
}
