package com.institute.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;

@Entity
@Table(name = "trainers")
public class Trainer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "trainerId")
    private Long trainerId;

    @Column(name = "trainerCode", nullable = false, unique = true, length = 20)
    private String trainerCode;

    @Column(name = "fullName", nullable = false, length = 120)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true, length = 120)
    private String email;

    @Column(name = "phone", nullable = false, length = 20)
    private String phone;

    @Column(name = "expertise", nullable = false, length = 150)
    private String expertise;

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @Transient
    private long batchCount;

    public Trainer() {
    }

    public Trainer(String trainerCode, String fullName, String email, String phone,
                   String expertise, boolean active) {
        this.trainerCode = trainerCode;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.expertise = expertise;
        this.active = active;
    }

    public Trainer(Long trainerId, String trainerCode, String fullName, String email, String phone,
                   String expertise, boolean active) {
        this.trainerId = trainerId;
        this.trainerCode = trainerCode;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.expertise = expertise;
        this.active = active;
    }

    public Long getTrainerId() {
        return trainerId;
    }

    public void setTrainerId(Long trainerId) {
        this.trainerId = trainerId;
    }

    public String getTrainerCode() {
        return trainerCode;
    }

    public void setTrainerCode(String trainerCode) {
        this.trainerCode = trainerCode;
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

    public String getExpertise() {
        return expertise;
    }

    public void setExpertise(String expertise) {
        this.expertise = expertise;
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
        return "Trainer [trainerId=" + trainerId + ", trainerCode=" + trainerCode + ", fullName=" + fullName
                + ", email=" + email + ", phone=" + phone + ", expertise=" + expertise + ", active=" + active + "]";
    }
}
