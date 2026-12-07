package com.institute.portal.entity;

import java.math.BigDecimal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "courses")
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "courseId")
    private Long courseId;

    @Column(name = "courseCode", nullable = false, unique = true, length = 20)
    private String courseCode;

    @Column(name = "title", nullable = false, length = 150)
    private String title;

    @Column(name = "category", nullable = false, length = 80)
    private String category;

    @Column(name = "durationHours", nullable = false)
    private Integer durationHours;

    @Column(name = "fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal fee;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @Transient
    private long batchCount;

    public Course() {
    }

    public Course(String courseCode, String title, String category, Integer durationHours,
                  BigDecimal fee, String description, boolean active) {
        this.courseCode = courseCode;
        this.title = title;
        this.category = category;
        this.durationHours = durationHours;
        this.fee = fee;
        this.description = description;
        this.active = active;
    }

    public Course(Long courseId, String courseCode, String title, String category, Integer durationHours,
                  BigDecimal fee, String description, boolean active) {
        this.courseId = courseId;
        this.courseCode = courseCode;
        this.title = title;
        this.category = category;
        this.durationHours = durationHours;
        this.fee = fee;
        this.description = description;
        this.active = active;
    }

    public Long getCourseId() {
        return courseId;
    }

    public void setCourseId(Long courseId) {
        this.courseId = courseId;
    }

    public String getCourseCode() {
        return courseCode;
    }

    public void setCourseCode(String courseCode) {
        this.courseCode = courseCode;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Integer getDurationHours() {
        return durationHours;
    }

    public void setDurationHours(Integer durationHours) {
        this.durationHours = durationHours;
    }

    public BigDecimal getFee() {
        return fee;
    }

    public void setFee(BigDecimal fee) {
        this.fee = fee;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public long getBatchCount() {
        return batchCount;
    }

    public void setBatchCount(long batchCount) {
        this.batchCount = batchCount;
    }

    @Override
    public String toString() {
        return "Course [courseId=" + courseId + ", courseCode=" + courseCode + ", title=" + title
                + ", category=" + category + ", durationHours=" + durationHours + ", fee=" + fee
                + ", active=" + active + "]";
    }
}
