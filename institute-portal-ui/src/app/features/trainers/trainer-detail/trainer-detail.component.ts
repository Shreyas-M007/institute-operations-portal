import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../../core/models/api-error.model';
import { Batch } from '../../../core/models/batch.model';
import { Trainer } from '../../../core/models/trainer.model';
import { BatchService } from '../../../core/services/batch.service';
import { TrainerService } from '../../../core/services/trainer.service';

@Component({
  selector: 'app-trainer-detail',
  standalone: false,
  templateUrl: './trainer-detail.component.html',
  styleUrls: ['./trainer-detail.component.css'],
})
export class TrainerDetailComponent implements OnInit {
  trainer: Trainer | null = null;
  batches: Batch[] = [];
  loading = true;
  errorMessage: string | null = null;
  confirmOpen = false;
  deleting = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private trainerService: TrainerService,
    private batchService: BatchService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading = true;
    this.trainerService.getById(id).subscribe({
      next: (t) => {
        this.trainer = t;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load trainer.').message;
        this.loading = false;
      },
    });
    this.batchService.getAll({ trainerId: id }).subscribe({
      next: (list) => {
        this.batches = list;
      },
    });
  }

  toggleActive(t: Trainer): void {
    this.trainerService
      .update(t.trainerId, {
        trainerCode: t.trainerCode,
        fullName: t.fullName,
        email: t.email,
        phone: t.phone,
        expertise: t.expertise,
        active: !t.active,
      })
      .subscribe({
        next: (updated) => {
          this.trainer = updated;
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Unable to update status.').message;
        },
      });
  }

  deleteTrainer(id: number): void {
    this.deleting = true;
    this.trainerService.delete(id).subscribe({
      next: () => {
        this.deleting = false;
        this.confirmOpen = false;
        this.router.navigate(['/trainers']);
      },
      error: (err) => {
        this.deleting = false;
        this.confirmOpen = false;
        this.errorMessage = parseApiError(err, 'Cannot delete trainer.').message;
      },
    });
  }
}
