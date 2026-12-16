import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  template: `
    @if (message()) {
      <div class="alert-box" [class]="'alert-' + type()" role="alert" aria-live="polite">
        <div class="alert-lead">
          <i [class]="'bi ' + iconClass()" aria-hidden="true"></i>
          <div>
            <div class="alert-title">{{ message() }}</div>
            @if (fieldErrorEntries().length > 0) {
              <ul class="alert-fields">
                @for (item of fieldErrorEntries(); track item.field) {
                  <li><strong>{{ item.field }}:</strong> {{ item.error }}</li>
                }
              </ul>
            }
          </div>
        </div>
        @if (dismissible()) {
          <button
            type="button"
            class="btn-close btn-sm mt-1"
            aria-label="Dismiss notification"
            (click)="dismissed.emit()"
          ></button>
        }
      </div>
    }
  `,
  styles: [
    `
      .alert-box {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.85rem 1rem;
        border-radius: var(--radius-md);
        border: 1px solid transparent;
        border-left-width: 4px;
        margin-bottom: 1.1rem;
        font-size: 0.88rem;
      }
      .alert-lead {
        display: flex;
        align-items: flex-start;
        gap: 0.65rem;
      }
      .alert-lead i {
        font-size: 1rem;
        margin-top: 2px;
      }
      .alert-error {
        background: var(--status-red-bg);
        color: var(--status-red-text);
        border-color: var(--status-red-border);
        border-left-color: #dc2626;
      }
      .alert-success {
        background: var(--status-green-bg);
        color: var(--status-green-text);
        border-color: var(--status-green-border);
        border-left-color: #059669;
      }
      .alert-warning {
        background: var(--status-amber-bg);
        color: var(--status-amber-text);
        border-color: var(--status-amber-border);
        border-left-color: #d97706;
      }
      .alert-info {
        background: var(--status-blue-bg);
        color: var(--status-blue-text);
        border-color: var(--status-blue-border);
        border-left-color: #2563eb;
      }
      .alert-title {
        font-weight: 600;
      }
      .alert-fields {
        margin: 0.4rem 0 0;
        padding-left: 1.1rem;
        font-size: 0.82rem;
      }
    `,
  ],
})
export class AlertBanner {
  readonly type = input<'error' | 'success' | 'warning' | 'info'>('error');
  readonly message = input<string | null>(null);
  readonly fieldErrors = input<Record<string, string>>({});
  readonly dismissible = input<boolean>(true);
  readonly dismissed = output<void>();

  readonly fieldErrorEntries = computed(() =>
    Object.entries(this.fieldErrors() ?? {}).map(([field, error]) => ({ field, error }))
  );

  iconClass(): string {
    switch (this.type()) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'warning':
        return 'bi-exclamation-circle-fill';
      case 'info':
        return 'bi-info-circle-fill';
      default:
        return 'bi-exclamation-triangle-fill';
    }
  }
}
