package com.institute.portal.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record CourseRequest(
        @NotBlank(message = "Course code is required")
        @Size(min = 3, max = 20, message = "Course code must be between 3 and 20 characters")
        String courseCode,

        @NotBlank(message = "Title is required")
        @Size(min = 3, max = 150, message = "Title must be between 3 and 150 characters")
        String title,

        @NotBlank(message = "Category is required")
        @Size(max = 80, message = "Category must not exceed 80 characters")
        String category,

        @NotNull(message = "Duration hours is required")
        @Min(value = 1, message = "Duration hours must be greater than 0")
        Integer durationHours,

        @NotNull(message = "Fee is required")
        @DecimalMin(value = "0.00", message = "Fee must be zero or positive")
        @Digits(integer = 8, fraction = 2, message = "Fee must have at most 8 integer digits and 2 decimals")
        BigDecimal fee,

        @Size(max = 5000, message = "Description must not exceed 5000 characters")
        String description,

        Boolean active
) {}
