import { Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="modal-backdrop-custom" (click)="onBackdropClick()">
        <div
          class="modal-panel"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="'confirm-dialog-title'"
          (click)="$event.stopPropagation()"
        >
          <div class="modal-top">
            <div class="modal-badge" [class]="variant() === 'danger' ? 'danger' : 'primary'">
              <i [class]="variant() === 'danger' ? 'bi bi-exclamation-triangle' : 'bi bi-question-circle'" aria-hidden="true"></i>
            </div>
            <button
              type="button"
              class="btn-close"
              aria-label="Close dialog"
              [disabled]="busy()"
              (click)="cancelled.emit()"
            ></button>
          </div>
          <h2 id="confirm-dialog-title" class="modal-title-custom">{{ title() }}</h2>
          <p class="modal-message">{{ message() }}</p>
          <div class="modal-actions">
            <button
              type="button"
              class="btn btn-soft"
              [disabled]="busy()"
              (click)="cancelled.emit()"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="btn"
              [class]="variant() === 'danger' ? 'btn-danger' : 'btn-brand'"
              [disabled]="busy()"
              (click)="confirmed.emit()"
            >
              @if (busy()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              }
              {{ confirmLabel() }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-backdrop-custom {
        position: fixed;
        inset: 0;
        background: rgba(17, 19, 21, 0.48);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        z-index: 1050;
      }
      .modal-panel {
        background: #ffffff;
        border: 1px solid var(--border-default);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-modal);
        width: 100%;
        max-width: 440px;
        padding: 1.4rem;
      }
      .modal-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        margin-bottom: 0.85rem;
      }
      .modal-badge {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.1rem;
      }
      .modal-badge.danger {
        background: var(--status-red-bg);
        color: var(--status-red-text);
      }
      .modal-badge.primary {
        background: var(--accent-soft);
        color: var(--accent);
      }
      .modal-title-custom {
        font-size: 1.08rem;
        font-weight: 700;
        margin: 0 0 0.45rem;
        color: var(--ink-primary);
      }
      .modal-message {
        color: var(--ink-secondary);
        font-size: 0.9rem;
        margin: 0 0 1.4rem;
        line-height: 1.5;
      }
      .modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.55rem;
      }
    `,
  ],
})
export class ConfirmDialog {
  readonly open = input(false);
  readonly title = input('Confirm Action');
  readonly message = input('Are you sure you want to continue?');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly variant = input<'danger' | 'primary'>('danger');
  readonly busy = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open() && !this.busy()) {
      this.cancelled.emit();
    }
  }

  onBackdropClick(): void {
    if (!this.busy()) {
      this.cancelled.emit();
    }
  }
}
