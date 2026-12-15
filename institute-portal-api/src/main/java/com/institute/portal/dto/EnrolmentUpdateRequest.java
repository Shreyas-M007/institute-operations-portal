package com.institute.portal.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EnrolmentUpdateRequest(
        Long studentId,
        Long batchId,
        LocalDate enrolmentDate,

        @NotBlank(message = "Status is required")
        @Pattern(regexp = "^(Enrolled|Waitlisted|Completed|Withdrawn)$", message = "Status must be Enrolled, Waitlisted, Completed, or Withdrawn")
        String status,

        @NotNull(message = "Attendance percentage is required")
        @DecimalMin(value = "0.00", message = "Attendance percentage must be at least 0")
        @DecimalMax(value = "100.00", message = "Attendance percentage must not exceed 100")
        @Digits(integer = 3, fraction = 2, message = "Attendance must have up to 2 decimal places")
        BigDecimal attendancePercentage,

        @Size(max = 255, message = "Remarks must not exceed 255 characters")
        String remarks
) {}
