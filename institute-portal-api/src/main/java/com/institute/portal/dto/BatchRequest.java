package com.institute.portal.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record BatchRequest(
        @NotBlank(message = "Batch code is required")
        @Size(min = 3, max = 25, message = "Batch code must be between 3 and 25 characters")
        String batchCode,

        @NotNull(message = "Course is required")
        Long courseId,

        @NotNull(message = "Trainer is required")
        Long trainerId,

        @NotNull(message = "Start date is required")
        LocalDate startDate,

        @NotNull(message = "End date is required")
        LocalDate endDate,

        @NotBlank(message = "Delivery mode is required")
        @Pattern(regexp = "^(Classroom|Online|Hybrid)$", message = "Mode must be Classroom, Online, or Hybrid")
        String mode,

        @NotNull(message = "Capacity is required")
        @Min(value = 1, message = "Capacity must be at least 1")
        Integer capacity,

        @NotBlank(message = "Batch status is required")
        @Pattern(regexp = "^(Scheduled|Running|Completed|Cancelled)$", message = "Status must be Scheduled, Running, Completed, or Cancelled")
        String status
) {}
