import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.removeItem('iop_theme');
    localStorage.removeItem('iop_density');
  });

  it('defaults to CoreUI Light and switches themes with Bootstrap data-bs-theme sync', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.activeTheme()).toBe('coreui-light');

    service.setTheme('coreui-dark');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.getAttribute('data-portal-theme')).toBe('coreui-dark');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');

    service.setTheme('sakai-emerald');
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.getAttribute('data-portal-theme')).toBe('sakai-emerald');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
  });

  it('toggles table density cleanly', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.density()).toBe('comfortable');

    service.toggleDensity();
    expect(service.density()).toBe('compact');
    expect(document.documentElement.getAttribute('data-density')).toBe('compact');
  });
});
