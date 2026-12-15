package com.institute.portal.dto;

public record TrainerResponse(
        Long trainerId,
        String trainerCode,
        String fullName,
        String email,
        String phone,
        String expertise,
        boolean active,
        long batchCount
) {}
