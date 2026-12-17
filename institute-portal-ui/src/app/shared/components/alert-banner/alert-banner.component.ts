import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  templateUrl: './alert-banner.component.html',
  styleUrl: './alert-banner.component.css',
})
export class AlertBannerComponent {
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
