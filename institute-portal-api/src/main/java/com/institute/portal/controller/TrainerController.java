package com.institute.portal.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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

import com.institute.portal.entity.Trainer;
import com.institute.portal.service.TrainerService;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/trainers")
public class TrainerController {

    private final TrainerService trainerService;

    public TrainerController(TrainerService trainerService) {
        this.trainerService = trainerService;
    }

    // POST /api/trainers -> Add single trainer
    @PostMapping
    public ResponseEntity<Trainer> addTrainer(@RequestBody Trainer trainer) {
        Trainer created = trainerService.addTrainer(trainer);
        return new ResponseEntity<>(created, HttpStatus.CREATED);
    }

    // POST /api/trainers/bulk -> Add multiple trainers
    @PostMapping("/bulk")
    public ResponseEntity<List<Trainer>> addMultipleTrainers(@RequestBody List<Trainer> trainers) {
        List<Trainer> createdList = trainerService.addMultipleTrainers(trainers);
        return new ResponseEntity<>(createdList, HttpStatus.CREATED);
    }

    // GET /api/trainers -> Get all trainers
    @GetMapping
    public ResponseEntity<List<Trainer>> getAllTrainers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Boolean active
    ) {
        return ResponseEntity.ok(trainerService.getAllTrainers(search, active));
    }

    // GET /api/trainers/{id} -> Get trainer by ID
    @GetMapping("/{id}")
    public ResponseEntity<Trainer> getTrainerById(@PathVariable Long id) {
        return ResponseEntity.ok(trainerService.getTrainerById(id));
    }

    // PUT /api/trainers/{id} -> Update trainer
    @PutMapping("/{id}")
    public ResponseEntity<Trainer> updateTrainer(@PathVariable Long id, @RequestBody Trainer updated) {
        return ResponseEntity.ok(trainerService.updateTrainer(id, updated));
    }

    // DELETE /api/trainers/{id} -> Delete trainer
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteTrainer(@PathVariable Long id) {
        return ResponseEntity.ok(trainerService.deleteTrainer(id));
    }
}
