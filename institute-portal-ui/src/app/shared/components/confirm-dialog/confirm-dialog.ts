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
          <div class="modal-header-custom">
            <h2 id="confirm-dialog-title" class="modal-title-custom">{{ title() }}</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close dialog"
              [disabled]="busy()"
              (click)="cancelled.emit()"
            ></button>
          </div>
          <p class="modal-message">{{ message() }}</p>
          <div class="modal-actions">
            <button
              type="button"
              class="btn btn-outline-secondary"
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
                <span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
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
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        z-index: 1050;
      }
      .modal-panel {
        background: #ffffff;
        border: 1px solid var(--border-default);
        border-radius: 14px;
        box-shadow: var(--shadow-modal);
        width: 100%;
        max-width: 440px;
        padding: 1.35rem;
      }
      .modal-header-custom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 0.75rem;
      }
      .modal-title-custom {
        font-size: 1.1rem;
        font-weight: 700;
        margin: 0;
        color: var(--text-primary);
      }
      .modal-message {
        color: var(--text-secondary);
        font-size: 0.92rem;
        margin: 0 0 1.35rem;
      }
      .modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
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
