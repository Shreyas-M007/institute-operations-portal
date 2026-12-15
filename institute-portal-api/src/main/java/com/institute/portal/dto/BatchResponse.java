package com.institute.portal.dto;

import java.time.LocalDate;

public record BatchResponse(
        Long batchId,
        String batchCode,
        Long courseId,
        String courseCode,
        String courseTitle,
        Long trainerId,
        String trainerCode,
        String trainerName,
        LocalDate startDate,
        LocalDate endDate,
        String mode,
        Integer capacity,
        long enrolledCount,
        long waitlistedCount,
        long remainingSeats,
        String status
) {}
