import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  template: `
    @if (message()) {
      <div
        class="alert-box"
        [class]="'alert-' + type()"
        role="alert"
        aria-live="polite"
      >
        <div class="alert-content">
          <div class="alert-title">{{ message() }}</div>
          @if (fieldErrorEntries().length > 0) {
            <ul class="alert-fields">
              @for (item of fieldErrorEntries(); track item.field) {
                <li><strong>{{ item.field }}:</strong> {{ item.error }}</li>
              }
            </ul>
          }
        </div>
        @if (dismissible()) {
          <button
            type="button"
            class="btn-close btn-sm"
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
        border-radius: 10px;
        border: 1px solid transparent;
        margin-bottom: 1rem;
        font-size: 0.9rem;
      }
      .alert-error {
        background: var(--status-red-bg);
        color: var(--status-red-text);
        border-color: var(--status-red-border);
      }
      .alert-success {
        background: var(--status-green-bg);
        color: var(--status-green-text);
        border-color: var(--status-green-border);
      }
      .alert-warning {
        background: var(--status-amber-bg);
        color: var(--status-amber-text);
        border-color: var(--status-amber-border);
      }
      .alert-info {
        background: var(--status-blue-bg);
        color: var(--status-blue-text);
        border-color: var(--status-blue-border);
      }
      .alert-title {
        font-weight: 600;
      }
      .alert-fields {
        margin: 0.4rem 0 0;
        padding-left: 1.15rem;
        font-size: 0.84rem;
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
}
