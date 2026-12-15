package com.institute.portal.dto;

import java.math.BigDecimal;

public record CourseResponse(
        Long courseId,
        String courseCode,
        String title,
        String category,
        Integer durationHours,
        BigDecimal fee,
        String description,
        boolean active,
        long batchCount
) {}
