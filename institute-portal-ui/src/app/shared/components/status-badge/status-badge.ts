import { Component, input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    <span class="status-pill" [class]="badgeClass()">
      <span class="status-dot" aria-hidden="true"></span>
      <span>{{ displayLabel() }}</span>
    </span>
  `,
  styles: [
    `
      .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.38rem;
        padding: 0.22rem 0.6rem;
        border-radius: 999px;
        font-size: 0.76rem;
        font-weight: 600;
        border: 1px solid transparent;
        white-space: nowrap;
      }
      .status-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background-color: currentColor;
      }
      .pill-green {
        background: var(--status-green-bg);
        color: var(--status-green-text);
        border-color: var(--status-green-border);
      }
      .pill-amber {
        background: var(--status-amber-bg);
        color: var(--status-amber-text);
        border-color: var(--status-amber-border);
      }
      .pill-blue {
        background: var(--status-blue-bg);
        color: var(--status-blue-text);
        border-color: var(--status-blue-border);
      }
      .pill-red {
        background: var(--status-red-bg);
        color: var(--status-red-text);
        border-color: var(--status-red-border);
      }
      .pill-slate {
        background: var(--status-slate-bg);
        color: var(--status-slate-text);
        border-color: var(--status-slate-border);
      }
    `,
  ],
})
export class StatusBadge {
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
    if (key === 'enrolled' || key === 'active' || key === 'running') {
      return 'pill-green';
    }
    if (key === 'waitlisted' || key === 'scheduled') {
      return 'pill-amber';
    }
    if (key === 'completed' || key === 'online' || key === 'hybrid') {
      return 'pill-blue';
    }
    if (key === 'withdrawn') {
      return 'pill-red';
    }
    return 'pill-slate';
  }
}
