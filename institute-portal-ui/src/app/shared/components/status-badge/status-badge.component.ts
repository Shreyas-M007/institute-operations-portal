import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: false,
  templateUrl: './status-badge.component.html',
  styleUrls: ['./status-badge.component.css'],
})
export class StatusBadgeComponent {
  @Input() status: string | boolean = '';

  displayLabel(): string {
    if (typeof this.status === 'boolean') {
      return this.status ? 'Active' : 'Inactive';
    }
    return this.status;
  }

  isMode(): boolean {
    const key = this.displayLabel().toLowerCase();
    return key === 'classroom' || key === 'online' || key === 'hybrid';
  }

  modeIcon(): string {
    const key = this.displayLabel().toLowerCase();
    if (key === 'online') return 'bi-laptop';
    if (key === 'hybrid') return 'bi-diagram-2';
    return 'bi-building';
  }

  statusIcon(): string {
    const key = this.displayLabel().toLowerCase();
    if (key === 'enrolled' || key === 'active' || key === 'running') return 'bi-check2-circle';
    if (key === 'waitlisted' || key === 'scheduled') return 'bi-clock';
    if (key === 'completed') return 'bi-check-circle-fill';
    if (key === 'withdrawn' || key === 'cancelled') return 'bi-x-circle';
    return 'bi-dash-circle';
  }

  badgeClass(): string {
    const key = this.displayLabel().toLowerCase();
    if (key === 'enrolled' || key === 'active' || key === 'running') return 'pill-green';
    if (key === 'waitlisted' || key === 'scheduled') return 'pill-amber';
    if (key === 'completed') return 'pill-blue';
    if (key === 'withdrawn' || key === 'cancelled') return 'pill-red';
    return 'pill-slate';
  }
}
