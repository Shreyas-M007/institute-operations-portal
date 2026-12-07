package com.institute.portal.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "students")
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "studentId")
    private Long studentId;

    @Column(name = "studentCode", nullable = false, unique = true, length = 20)
    private String studentCode;

    @Column(name = "fullName", nullable = false, length = 120)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true, length = 120)
    private String email;

    @Column(name = "phone", nullable = false, length = 20)
    private String phone;

    @Column(name = "qualification", nullable = false, length = 100)
    private String qualification;

    @Column(name = "registrationDate", nullable = false)
    private LocalDate registrationDate;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "Active";

    @Transient
    private long enrolmentCount;

    public Student() {
    }

    public Student(String studentCode, String fullName, String email, String phone,
                   String qualification, LocalDate registrationDate, String status) {
        this.studentCode = studentCode;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.qualification = qualification;
        this.registrationDate = registrationDate;
        this.status = status;
    }

    public Student(Long studentId, String studentCode, String fullName, String email, String phone,
                   String qualification, LocalDate registrationDate, String status) {
        this.studentId = studentId;
        this.studentCode = studentCode;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.qualification = qualification;
        this.registrationDate = registrationDate;
        this.status = status;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getStudentCode() {
        return studentCode;
    }

    public void setStudentCode(String studentCode) {
        this.studentCode = studentCode;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getQualification() {
        return qualification;
    }

    public void setQualification(String qualification) {
        this.qualification = qualification;
    }

    public LocalDate getRegistrationDate() {
        return registrationDate;
    }

    public void setRegistrationDate(LocalDate registrationDate) {
        this.registrationDate = registrationDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public long getEnrolmentCount() {
        return enrolmentCount;
    }

    public void setEnrolmentCount(long enrolmentCount) {
        this.enrolmentCount = enrolmentCount;
    }

    @Override
    public String toString() {
        return "Student [studentId=" + studentId + ", studentCode=" + studentCode + ", fullName=" + fullName
                + ", email=" + email + ", phone=" + phone + ", qualification=" + qualification
                + ", registrationDate=" + registrationDate + ", status=" + status + "]";
    }
}
