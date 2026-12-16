import { Component, OnInit } from '@angular/core';
import { parseApiError } from '../../../core/models/api-error.model';
import { Trainer } from '../../../core/models/trainer.model';
import { TrainerService } from '../../../core/services/trainer.service';

@Component({
  selector: 'app-trainer-list',
  standalone: false,
  templateUrl: './trainer-list.component.html',
  styleUrls: ['./trainer-list.component.css'],
})
export class TrainerListComponent implements OnInit {
  trainers: Trainer[] = [];
  loading = true;
  search = '';
  activeFilter: 'all' | 'true' | 'false' = 'all';
  errorMessage: string | null = null;
  successMessage: string | null = null;
  deleteTarget: Trainer | null = null;
  deleting = false;

  constructor(private trainerService: TrainerService) {}

  ngOnInit(): void {
    this.loadTrainers();
  }

  onSearchChange(val: string): void {
    this.search = val;
    this.loadTrainers();
  }

  onFilterChange(val: 'all' | 'true' | 'false'): void {
    this.activeFilter = val;
    this.loadTrainers();
  }

  loadTrainers(): void {
    this.loading = true;
    const active = this.activeFilter === 'all' ? null : this.activeFilter === 'true';
    this.trainerService.getAll(this.search, active).subscribe({
      next: (data) => {
        this.trainers = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = parseApiError(err, 'Failed to load trainers.').message;
        this.loading = false;
      },
    });
  }

  toggleActive(trainer: Trainer): void {
    this.errorMessage = null;
    this.trainerService
      .update(trainer.trainerId, {
        trainerCode: trainer.trainerCode,
        fullName: trainer.fullName,
        email: trainer.email,
        phone: trainer.phone,
        expertise: trainer.expertise,
        active: !trainer.active,
      })
      .subscribe({
        next: (updated) => {
          this.successMessage = `Trainer ${updated.trainerCode} marked as ${updated.active ? 'Active' : 'Inactive'}.`;
          this.loadTrainers();
        },
        error: (err) => {
          this.errorMessage = parseApiError(err, 'Unable to update trainer status.').message;
        },
      });
  }

  promptDelete(trainer: Trainer): void {
    this.errorMessage = null;
    this.deleteTarget = trainer;
  }

  confirmDelete(): void {
    const target = this.deleteTarget;
    if (!target) return;
    this.deleting = true;
    this.trainerService.delete(target.trainerId).subscribe({
      next: () => {
        this.deleting = false;
        this.deleteTarget = null;
        this.successMessage = `Trainer ${target.trainerCode} deleted.`;
        this.loadTrainers();
      },
      error: (err) => {
        this.deleting = false;
        this.deleteTarget = null;
        this.errorMessage = parseApiError(err, 'Cannot delete trainer.').message;
      },
    });
  }
}
