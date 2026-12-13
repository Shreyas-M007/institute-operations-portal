package com.institute.portal.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.institute.portal.entity.Batch;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.CourseRepository;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.repository.StudentRepository;
import com.institute.portal.repository.TrainerRepository;

@Service
public class DashboardServiceImpl implements DashboardService {

    private final CourseRepository courseRepository;
    private final TrainerRepository trainerRepository;
    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final EnrolmentRepository enrolmentRepository;
    private final BatchService batchService;

    public DashboardServiceImpl(
            CourseRepository courseRepository,
            TrainerRepository trainerRepository,
            StudentRepository studentRepository,
            BatchRepository batchRepository,
            EnrolmentRepository enrolmentRepository,
            BatchService batchService
    ) {
        this.courseRepository = courseRepository;
        this.trainerRepository = trainerRepository;
        this.studentRepository = studentRepository;
        this.batchRepository = batchRepository;
        this.enrolmentRepository = enrolmentRepository;
        this.batchService = batchService;
    }

    @Override
    public Map<String, Object> getSummary() {
        List<Batch> batches = batchService.enrichBatches(batchRepository.findAllByOrderByStartDateDescBatchIdDesc());
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("activeCourses", courseRepository.countByActiveTrue());
        summary.put("totalCourses", courseRepository.count());
        summary.put("activeTrainers", trainerRepository.countByActiveTrue());
        summary.put("runningBatches", batchRepository.countByStatusIgnoreCase("Running"));
        summary.put("scheduledBatches", batchRepository.countByStatusIgnoreCase("Scheduled"));
        summary.put("totalStudents", studentRepository.count());
        summary.put("activeStudents", studentRepository.countByStatusIgnoreCase("Active"));
        summary.put("activeEnrolments", enrolmentRepository.countByStatus("Enrolled"));
        summary.put("waitlistedEnrolments", enrolmentRepository.countByStatus("Waitlisted"));
        summary.put("totalEnrolments", enrolmentRepository.count());
        summary.put("batches", batches);
        return summary;
    }
}
