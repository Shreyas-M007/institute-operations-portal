package com.institute.portal.dto;

import java.time.LocalDate;

public record StudentResponse(
        Long studentId,
        String studentCode,
        String fullName,
        String email,
        String phone,
        String qualification,
        LocalDate registrationDate,
        String status,
        long enrolmentCount
) {}
