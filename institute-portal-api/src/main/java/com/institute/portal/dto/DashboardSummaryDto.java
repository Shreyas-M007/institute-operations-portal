package com.institute.portal.dto;

import java.util.List;

public record DashboardSummaryDto(
        long activeCourses,
        long totalCourses,
        long activeTrainers,
        long runningBatches,
        long scheduledBatches,
        long totalStudents,
        long activeStudents,
        long activeEnrolments,
        long waitlistedEnrolments,
        long totalEnrolments,
        List<BatchResponse> batches
) {}
