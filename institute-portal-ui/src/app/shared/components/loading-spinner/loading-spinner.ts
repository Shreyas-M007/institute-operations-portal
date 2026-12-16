import { Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div class="skeleton-wrap" role="status" aria-busy="true" [attr.aria-label]="label()">
      <div class="skeleton-row">
        <div class="skeleton-bar w-25"></div>
        <div class="skeleton-bar w-50"></div>
        <div class="skeleton-bar w-25"></div>
      </div>
      <div class="skeleton-row">
        <div class="skeleton-bar w-25"></div>
        <div class="skeleton-bar w-75"></div>
      </div>
      <div class="skeleton-row">
        <div class="skeleton-bar w-50"></div>
        <div class="skeleton-bar w-25"></div>
      </div>
      <span class="visually-hidden">{{ label() }}</span>
    </div>
  `,
  styles: [
    `
      .skeleton-wrap {
        padding: 1.35rem;
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
      }
      .skeleton-row {
        display: flex;
        gap: 0.75rem;
      }
      .skeleton-bar {
        height: 16px;
        border-radius: 6px;
        background: linear-gradient(90deg, #f0eee8 25%, #e7e4dc 50%, #f0eee8 75%);
        background-size: 200% 100%;
        animation: shimmer 1.2s infinite linear;
      }
      @keyframes shimmer {
        from {
          background-position: 200% 0;
        }
        to {
          background-position: -200% 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .skeleton-bar {
          animation: none;
        }
      }
    `,
  ],
})
export class LoadingSpinner {
  readonly label = input('Loading records...');
}
