import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  templateUrl: './alert-banner.component.html',
  styleUrls: ['./alert-banner.component.css']
})
export class AlertBannerComponent {
  @Input() type: 'error' | 'success' | 'warning' | 'info' = 'error';
  @Input() message: string | null = null;
  @Input() fieldErrors: Record<string, string> = {};
  @Input() dismissible = true;
  @Output() dismissed = new EventEmitter<void>();

  get fieldErrorEntries(): { field: string; error: string }[] {
    return Object.entries(this.fieldErrors ?? {}).map(([field, error]) => ({ field, error }));
  }

  iconClass(): string {
    switch (this.type) {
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
