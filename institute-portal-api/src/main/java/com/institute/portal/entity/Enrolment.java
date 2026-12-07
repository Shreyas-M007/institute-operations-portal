package com.institute.portal.entity;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "enrolments")
public class Enrolment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "enrolmentId")
    private Long enrolmentId;

    @Column(name = "studentId", nullable = false)
    private Long studentId;

    @Column(name = "batchId", nullable = false)
    private Long batchId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studentId", insertable = false, updatable = false)
    private Student student;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "batchId", insertable = false, updatable = false)
    private Batch batch;

    @Column(name = "enrolmentDate", nullable = false)
    private LocalDate enrolmentDate;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "Enrolled";

    @Column(name = "attendancePercentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal attendancePercentage = BigDecimal.ZERO;

    @Column(name = "remarks", length = 255)
    private String remarks;

    @Transient
    private String studentCode;

    @Transient
    private String studentName;

    @Transient
    private String studentEmail;

    @Transient
    private String batchCode;

    @Transient
    private String courseTitle;

    public Enrolment() {
    }

    public Enrolment(Long studentId, Long batchId, LocalDate enrolmentDate, String status,
                     BigDecimal attendancePercentage, String remarks) {
        this.studentId = studentId;
        this.batchId = batchId;
        this.enrolmentDate = enrolmentDate;
        this.status = status;
        this.attendancePercentage = attendancePercentage;
        this.remarks = remarks;
    }

    public Enrolment(Long enrolmentId, Long studentId, Long batchId, LocalDate enrolmentDate, String status,
                     BigDecimal attendancePercentage, String remarks) {
        this.enrolmentId = enrolmentId;
        this.studentId = studentId;
        this.batchId = batchId;
        this.enrolmentDate = enrolmentDate;
        this.status = status;
        this.attendancePercentage = attendancePercentage;
        this.remarks = remarks;
    }

    public Long getEnrolmentId() {
        return enrolmentId;
    }

    public void setEnrolmentId(Long enrolmentId) {
        this.enrolmentId = enrolmentId;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public Long getBatchId() {
        return batchId;
    }

    public void setBatchId(Long batchId) {
        this.batchId = batchId;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public Batch getBatch() {
        return batch;
    }

    public void setBatch(Batch batch) {
        this.batch = batch;
    }

    public LocalDate getEnrolmentDate() {
        return enrolmentDate;
    }

    public void setEnrolmentDate(LocalDate enrolmentDate) {
        this.enrolmentDate = enrolmentDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public BigDecimal getAttendancePercentage() {
        return attendancePercentage;
    }

    public void setAttendancePercentage(BigDecimal attendancePercentage) {
        this.attendancePercentage = attendancePercentage;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public String getStudentCode() {
        return studentCode;
    }

    public void setStudentCode(String studentCode) {
        this.studentCode = studentCode;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getStudentEmail() {
        return studentEmail;
    }

    public void setStudentEmail(String studentEmail) {
        this.studentEmail = studentEmail;
    }

    public String getBatchCode() {
        return batchCode;
    }

    public void setBatchCode(String batchCode) {
        this.batchCode = batchCode;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public void setCourseTitle(String courseTitle) {
        this.courseTitle = courseTitle;
    }

    @Override
    public String toString() {
        return "Enrolment [enrolmentId=" + enrolmentId + ", studentId=" + studentId + ", batchId=" + batchId
                + ", enrolmentDate=" + enrolmentDate + ", status=" + status
                + ", attendancePercentage=" + attendancePercentage + ", remarks=" + remarks + "]";
    }
}
