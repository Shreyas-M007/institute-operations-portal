package com.institute.portal.service;

import java.util.List;

import com.institute.portal.entity.Batch;

public interface BatchService {
    Batch addBatch(Batch batch);
    List<Batch> addMultipleBatches(List<Batch> batches);
    List<Batch> getAllBatches(String search, String status, Long courseId, Long trainerId);
    List<Batch> getBatchesByStatus(String status);
    Batch getBatchById(Long id);
    Batch updateBatch(Long id, Batch updated);
    String deleteBatch(Long id);
    List<Batch> enrichBatches(List<Batch> batches);
}
