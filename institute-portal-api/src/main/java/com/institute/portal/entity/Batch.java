package com.institute.portal.entity;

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
@Table(name = "batches")
public class Batch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "batchId")
    private Long batchId;

    @Column(name = "batchCode", nullable = false, unique = true, length = 25)
    private String batchCode;

    @Column(name = "courseId", nullable = false)
    private Long courseId;

    @Column(name = "trainerId", nullable = false)
    private Long trainerId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "courseId", insertable = false, updatable = false)
    private Course course;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trainerId", insertable = false, updatable = false)
    private Trainer trainer;

    @Column(name = "startDate", nullable = false)
    private LocalDate startDate;

    @Column(name = "endDate", nullable = false)
    private LocalDate endDate;

    @Column(name = "mode", nullable = false, length = 20)
    private String mode;

    @Column(name = "capacity", nullable = false)
    private Integer capacity;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "Scheduled";

    @Transient
    private String courseCode;

    @Transient
    private String courseTitle;

    @Transient
    private String trainerCode;

    @Transient
    private String trainerName;

    @Transient
    private long enrolledCount;

    @Transient
    private long waitlistedCount;

    @Transient
    private long remainingSeats;

    public Batch() {
    }

    public Batch(String batchCode, Long courseId, Long trainerId, LocalDate startDate,
                 LocalDate endDate, String mode, Integer capacity, String status) {
        this.batchCode = batchCode;
        this.courseId = courseId;
        this.trainerId = trainerId;
        this.startDate = startDate;
        this.endDate = endDate;
        this.mode = mode;
        this.capacity = capacity;
        this.status = status;
    }

    public Batch(Long batchId, String batchCode, Long courseId, Long trainerId, LocalDate startDate,
                 LocalDate endDate, String mode, Integer capacity, String status) {
        this.batchId = batchId;
        this.batchCode = batchCode;
        this.courseId = courseId;
        this.trainerId = trainerId;
        this.startDate = startDate;
        this.endDate = endDate;
        this.mode = mode;
        this.capacity = capacity;
        this.status = status;
    }

    public Long getBatchId() {
        return batchId;
    }

    public void setBatchId(Long batchId) {
        this.batchId = batchId;
    }

    public String getBatchCode() {
        return batchCode;
    }

    public void setBatchCode(String batchCode) {
        this.batchCode = batchCode;
    }

    public Long getCourseId() {
        return courseId;
    }

    public void setCourseId(Long courseId) {
        this.courseId = courseId;
    }

    public Long getTrainerId() {
        return trainerId;
    }

    public void setTrainerId(Long trainerId) {
        this.trainerId = trainerId;
    }

    public Course getCourse() {
        return course;
    }

    public void setCourse(Course course) {
        this.course = course;
    }

    public Trainer getTrainer() {
        return trainer;
    }

    public void setTrainer(Trainer trainer) {
        this.trainer = trainer;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getCourseCode() {
        return courseCode;
    }

    public void setCourseCode(String courseCode) {
        this.courseCode = courseCode;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public void setCourseTitle(String courseTitle) {
        this.courseTitle = courseTitle;
    }

    public String getTrainerCode() {
        return trainerCode;
    }

    public void setTrainerCode(String trainerCode) {
        this.trainerCode = trainerCode;
    }

    public String getTrainerName() {
        return trainerName;
    }

    public void setTrainerName(String trainerName) {
        this.trainerName = trainerName;
    }

    public long getEnrolledCount() {
        return enrolledCount;
    }

    public void setEnrolledCount(long enrolledCount) {
        this.enrolledCount = enrolledCount;
    }

    public long getWaitlistedCount() {
        return waitlistedCount;
    }

    public void setWaitlistedCount(long waitlistedCount) {
        this.waitlistedCount = waitlistedCount;
    }

    public long getRemainingSeats() {
        return remainingSeats;
    }

    public void setRemainingSeats(long remainingSeats) {
        this.remainingSeats = remainingSeats;
    }

    @Override
    public String toString() {
        return "Batch [batchId=" + batchId + ", batchCode=" + batchCode + ", courseId=" + courseId
                + ", trainerId=" + trainerId + ", startDate=" + startDate + ", endDate=" + endDate
                + ", mode=" + mode + ", capacity=" + capacity + ", status=" + status + "]";
    }
}
