package com.institute.portal.service;

import com.institute.portal.dto.BatchResponse;
import com.institute.portal.dto.DashboardSummaryDto;
import com.institute.portal.repository.BatchRepository;
import com.institute.portal.repository.CourseRepository;
import com.institute.portal.repository.EnrolmentRepository;
import com.institute.portal.repository.StudentRepository;
import com.institute.portal.repository.TrainerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final CourseRepository courseRepository;
    private final TrainerRepository trainerRepository;
    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final EnrolmentRepository enrolmentRepository;
    private final BatchService batchService;

    public DashboardService(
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

    public DashboardSummaryDto getSummary() {
        List<BatchResponse> batches = batchService.toResponses(batchRepository.findAllByOrderByStartDateDescBatchIdDesc());
        return new DashboardSummaryDto(
                courseRepository.countByActiveTrue(),
                courseRepository.count(),
                trainerRepository.countByActiveTrue(),
                batchRepository.countByStatusIgnoreCase("Running"),
                batchRepository.countByStatusIgnoreCase("Scheduled"),
                studentRepository.count(),
                studentRepository.countByStatusIgnoreCase("Active"),
                enrolmentRepository.countByStatus("Enrolled"),
                enrolmentRepository.countByStatus("Waitlisted"),
                enrolmentRepository.count(),
                batches
        );
    }
}
