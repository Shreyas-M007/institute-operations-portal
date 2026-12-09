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

import com.institute.portal.entity.Trainer;
import com.institute.portal.exception.BusinessRuleException;
import com.institute.portal.exception.DuplicateResourceException;
import com.institute.portal.exception.InvalidDataException;
import com.institute.portal.exception.ResourceNotFoundException;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.TrainerRepository;

@Service
public class TrainerServiceImpl implements TrainerService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^\\+?[0-9]{10,15}$");

    private final TrainerRepository trainerRepository;
    private final BatchRepository batchRepository;

    public TrainerServiceImpl(TrainerRepository trainerRepository, BatchRepository batchRepository) {
        this.trainerRepository = trainerRepository;
        this.batchRepository = batchRepository;
    }

    @Override
    @Transactional
    public Trainer addTrainer(Trainer trainer) {
        if (trainer == null) {
            throw new InvalidDataException("Trainer cannot be null");
        }
        validateTrainer(trainer);
        String code = trainer.getTrainerCode().trim();
        String email = trainer.getEmail().trim();
        if (trainerRepository.existsByTrainerCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Trainer code '" + code + "' already exists.");
        }
        if (trainerRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("Trainer email '" + email + "' is already registered.");
        }

        trainer.setTrainerId(null);
        normalizeFields(trainer, code, email);
        Trainer saved = trainerRepository.save(trainer);
        saved.setBatchCount(0L);
        return saved;
    }

    @Override
    @Transactional
    public List<Trainer> addMultipleTrainers(List<Trainer> trainers) {
        if (trainers == null || trainers.isEmpty()) {
            throw new InvalidDataException("Trainer list cannot be empty");
        }
        Set<String> seenCodes = new HashSet<>();
        Set<String> seenEmails = new HashSet<>();
        for (Trainer trainer : trainers) {
            if (trainer == null) {
                throw new InvalidDataException("Trainer item cannot be null");
            }
            validateTrainer(trainer);
            String code = trainer.getTrainerCode().trim();
            String email = trainer.getEmail().trim();
            if (!seenCodes.add(code.toLowerCase(Locale.ROOT)) || trainerRepository.existsByTrainerCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Trainer code '" + code + "' already exists.");
            }
            if (!seenEmails.add(email.toLowerCase(Locale.ROOT)) || trainerRepository.existsByEmailIgnoreCase(email)) {
                throw new DuplicateResourceException("Trainer email '" + email + "' is already registered.");
            }
            trainer.setTrainerId(null);
            normalizeFields(trainer, code, email);
        }
        List<Trainer> saved = trainerRepository.saveAll(trainers);
        saved.forEach(t -> t.setBatchCount(0L));
        return saved;
    }

    @Override
    public List<Trainer> getAllTrainers(String search, Boolean active) {
        Map<Long, Long> batchCounts = new HashMap<>();
        for (Object[] row : batchRepository.countGroupedByTrainer()) {
            batchCounts.put((Long) row[0], (Long) row[1]);
        }

        String q = normalizeQuery(search);
        List<Trainer> trainers = trainerRepository.findAllByOrderByTrainerIdDesc().stream()
                .filter(t -> active == null || t.isActive() == active)
                .filter(t -> q == null
                        || t.getTrainerCode().toLowerCase(Locale.ROOT).contains(q)
                        || t.getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || t.getEmail().toLowerCase(Locale.ROOT).contains(q)
                        || t.getExpertise().toLowerCase(Locale.ROOT).contains(q))
                .toList();
        trainers.forEach(t -> t.setBatchCount(batchCounts.getOrDefault(t.getTrainerId(), 0L)));
        return trainers;
    }

    @Override
    public Trainer getTrainerById(Long id) {
        Trainer trainer = trainerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Trainer not found with id: " + id));
        trainer.setBatchCount(batchRepository.countByTrainerId(id));
        return trainer;
    }

    @Override
    @Transactional
    public Trainer updateTrainer(Long id, Trainer updated) {
        if (updated == null) {
            throw new InvalidDataException("Updated trainer data cannot be null");
        }
        Trainer existing = getTrainerById(id);
        validateTrainer(updated);
        String code = updated.getTrainerCode().trim();
        String email = updated.getEmail().trim();
        if (trainerRepository.existsByTrainerCodeIgnoreCaseAndTrainerIdNot(code, id)) {
            throw new DuplicateResourceException("Trainer code '" + code + "' already exists.");
        }
        if (trainerRepository.existsByEmailIgnoreCaseAndTrainerIdNot(email, id)) {
            throw new DuplicateResourceException("Trainer email '" + email + "' is already registered.");
        }

        existing.setTrainerCode(code);
        existing.setFullName(updated.getFullName().trim());
        existing.setEmail(email);
        existing.setPhone(updated.getPhone().trim());
        existing.setExpertise(updated.getExpertise().trim());
        existing.setActive(updated.isActive());

        Trainer saved = trainerRepository.save(existing);
        saved.setBatchCount(batchRepository.countByTrainerId(id));
        return saved;
    }

    @Override
    @Transactional
    public String deleteTrainer(Long id) {
        Trainer existing = getTrainerById(id);
        long linkedBatches = batchRepository.countByTrainerId(id);
        if (linkedBatches > 0) {
            throw new BusinessRuleException(
                    "Cannot delete trainer '" + existing.getTrainerCode() + "' because " + linkedBatches
                            + " batch(es) are assigned to them. Deactivate the trainer instead (set active = false)."
            );
        }
        trainerRepository.deleteById(id);
        return "Deleted trainer with id: " + id;
    }

    private void validateTrainer(Trainer trainer) {
        String code = trainer.getTrainerCode() == null ? "" : trainer.getTrainerCode().trim();
        if (code.length() < 3 || code.length() > 20) {
            throw new InvalidDataException("Trainer code must be between 3 and 20 characters");
        }
        String name = trainer.getFullName() == null ? "" : trainer.getFullName().trim();
        if (name.length() < 2 || name.length() > 120) {
            throw new InvalidDataException("Trainer full name must be between 2 and 120 characters");
        }
        String email = trainer.getEmail() == null ? "" : trainer.getEmail().trim();
        if (!EMAIL_PATTERN.matcher(email).matches() || email.length() > 120) {
            throw new InvalidDataException("Please enter a valid trainer email address");
        }
        String phone = trainer.getPhone() == null ? "" : trainer.getPhone().trim();
        if (!PHONE_PATTERN.matcher(phone).matches()) {
            throw new InvalidDataException("Phone must contain 10 to 15 digits");
        }
        String expertise = trainer.getExpertise() == null ? "" : trainer.getExpertise().trim();
        if (expertise.isEmpty() || expertise.length() > 150) {
            throw new InvalidDataException("Trainer expertise cannot be blank");
        }
    }

    private void normalizeFields(Trainer trainer, String code, String email) {
        trainer.setTrainerCode(code);
        trainer.setFullName(trainer.getFullName().trim());
        trainer.setEmail(email);
        trainer.setPhone(trainer.getPhone().trim());
        trainer.setExpertise(trainer.getExpertise().trim());
    }

    private String normalizeQuery(String search) {
        if (search == null || search.isBlank()) {
            return null;
        }
        return search.trim().toLowerCase(Locale.ROOT);
    }
}
