package com.institute.portal.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EnrolmentResponse(
        Long enrolmentId,
        Long studentId,
        String studentCode,
        String studentName,
        String studentEmail,
        Long batchId,
        String batchCode,
        String courseTitle,
        LocalDate enrolmentDate,
        String status,
        BigDecimal attendancePercentage,
        String remarks
) {}
