package com.institute.portal.service;

import java.util.List;

import com.institute.portal.entity.Trainer;

public interface TrainerService {
    Trainer addTrainer(Trainer trainer);
    List<Trainer> addMultipleTrainers(List<Trainer> trainers);
    List<Trainer> getAllTrainers(String search, Boolean active);
    Trainer getTrainerById(Long id);
    Trainer updateTrainer(Long id, Trainer updated);
    String deleteTrainer(Long id);
}
