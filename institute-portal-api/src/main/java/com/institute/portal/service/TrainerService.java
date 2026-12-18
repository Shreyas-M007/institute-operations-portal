package com.institute.portal.service;

import com.institute.portal.dto.TrainerRequest;
import com.institute.portal.dto.TrainerResponse;
import com.institute.portal.entity.Trainer;

import java.util.List;

public interface TrainerService {

    List<TrainerResponse> findAll(String search, Boolean active);

    TrainerResponse findById(Long id);

    TrainerResponse create(TrainerRequest request);

    TrainerResponse update(Long id, TrainerRequest request);

    void delete(Long id);

    Trainer getEntity(Long id);
}
