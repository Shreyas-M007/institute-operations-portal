package com.institute.portal.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record StudentRequest(
        @NotBlank(message = "Student code is required")
        @Size(min = 3, max = 20, message = "Student code must be between 3 and 20 characters")
        String studentCode,

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 120, message = "Email must not exceed 120 characters")
        String email,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^\\+?[0-9]{10,15}$", message = "Phone must contain 10 to 15 digits")
        String phone,

        @NotBlank(message = "Qualification is required")
        @Size(max = 100, message = "Qualification must not exceed 100 characters")
        String qualification,

        @NotNull(message = "Registration date is required")
        LocalDate registrationDate,

        @NotBlank(message = "Status is required")
        @Pattern(regexp = "^(Active|Inactive)$", message = "Status must be Active or Inactive")
        String status
) {}
