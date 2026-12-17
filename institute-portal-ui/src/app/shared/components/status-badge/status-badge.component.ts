import { Component, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.css',
})
export class StatusBadgeComponent {
  readonly status = input<string | boolean>('');

  displayLabel(): string {
    const val = this.status();
    if (typeof val === 'boolean') {
      return val ? 'Active' : 'Inactive';
    }
    return val;
  }

  badgeClass(): string {
    const key = this.displayLabel().toLowerCase();
    if (key === 'enrolled' || key === 'active' || key === 'running') return 'pill-green';
    if (key === 'waitlisted' || key === 'scheduled') return 'pill-amber';
    if (key === 'completed' || key === 'online' || key === 'hybrid') return 'pill-blue';
    if (key === 'withdrawn' || key === 'cancelled') return 'pill-red';
    return 'pill-slate';
  }
}
