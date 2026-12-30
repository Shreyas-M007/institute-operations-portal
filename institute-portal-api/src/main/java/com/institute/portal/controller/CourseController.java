package com.institute.portal.controller;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

import com.institute.portal.entity.Course;
import com.institute.portal.service.CourseService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    // POST /api/courses -> Add single course
    @PostMapping
    public ResponseEntity<Course> addCourse(@RequestBody Course course) {
        Course created = courseService.addCourse(course);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    // POST /api/courses/bulk -> Add multiple courses
    @PostMapping("/bulk")
    public ResponseEntity<List<Course>> addMultipleCourses(@RequestBody List<Course> courses) {
        List<Course> createdList = courseService.addMultipleCourses(courses);
        return new ResponseEntity<>(createdList, HttpStatus.CREATED);
    }

    // GET /api/courses -> Get all courses
    @GetMapping
    public ResponseEntity<List<Course>> getAllCourses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active
    ) {
        return ResponseEntity.ok(courseService.getAllCourses(search, active));
    }

    // GET /api/courses/exchange-rates -> Live INR conversion rates from Frankfurter API
    @GetMapping("/exchange-rates")
    @SuppressWarnings("unchecked")
    public ResponseEntity<Map<String, Object>> getExchangeRates() {
        try {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(Duration.ofSeconds(5));
            factory.setReadTimeout(Duration.ofSeconds(5));

            Map<String, Object> response = RestClient.builder()
                    .requestFactory(factory)
                    .build()
                    .get()
                    .uri("https://api.frankfurter.dev/v1/latest?base=INR&symbols=USD,EUR,GBP")
                    .retrieve()
                    .body(Map.class);

            if (response == null || !response.containsKey("rates")) {
                return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                        .body(Map.of("message", "Live exchange rates are temporarily unavailable."));
            }
            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("message", "Live exchange rates are temporarily unavailable."));
        }
    }

    // GET /api/courses/{id} -> Get course by ID
    @GetMapping("/{id}")
    public ResponseEntity<Course> getCourseById(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.getCourseById(id));
    }

    // GET /api/courses/category/{category} -> Filter courses by category
    @GetMapping("/category/{category}")
    public ResponseEntity<List<Course>> getCoursesByCategory(@PathVariable String category) {
        return ResponseEntity.ok(courseService.getCoursesByCategory(category));
    }

    // PUT /api/courses/{id} -> Update course
    @PutMapping("/{id}")
    public ResponseEntity<Course> updateCourse(@PathVariable Long id, @RequestBody Course updated) {
        return ResponseEntity.ok(courseService.updateCourse(id, updated));
    }

    // DELETE /api/courses/{id} -> Delete course
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteCourse(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.deleteCourse(id));
    }
}
