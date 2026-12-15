import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div class="loading-wrap" role="status" aria-live="polite">
      <div class="spinner-border text-secondary spinner-sm" aria-hidden="true"></div>
      <span>{{ label() }}</span>
    </div>
  `,
  styles: [
    `
      .loading-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.65rem;
        padding: 2.5rem 1rem;
        color: var(--text-secondary);
        font-size: 0.92rem;
        font-weight: 500;
      }
      .spinner-sm {
        width: 1.25rem;
        height: 1.25rem;
        border-width: 0.16em;
      }
    `,
  ],
})
export class LoadingSpinner {
  readonly label = input('Loading records...');
}
