import { Injectable, computed, signal } from '@angular/core';

export type PortalThemeId =
  | 'coreui-light'
  | 'coreui-dark'
  | 'sakai-emerald'
  | 'collegiate-navy';
export type TableDensity = 'comfortable' | 'compact';

export interface PortalThemeOption {
  id: PortalThemeId;
  label: string;
  subtitle: string;
  swatch: string;
  accentSwatch: string;
  isDark: boolean;
}

export const PORTAL_THEMES: PortalThemeOption[] = [
  {
    id: 'coreui-light',
    label: 'CoreUI Light',
    subtitle: 'Dark #212631 sidebar & light body',
    swatch: '#212631',
    accentSwatch: '#5856d6',
    isDark: false,
  },
  {
    id: 'coreui-dark',
    label: 'CoreUI Dark',
    subtitle: 'Midnight slate & indigo',
    swatch: '#1d222b',
    accentSwatch: '#7270e0',
    isDark: true,
  },
  {
    id: 'sakai-emerald',
    label: 'Sakai Emerald',
    subtitle: 'Aura emerald & white cards',
    swatch: '#10b981',
    accentSwatch: '#059669',
    isDark: false,
  },
  {
    id: 'collegiate-navy',
    label: 'Collegiate Navy',
    subtitle: 'Oxford navy & gold crest',
    swatch: '#13294b',
    accentSwatch: '#d97706',
    isDark: false,
  },
];

const THEME_STORAGE_KEY = 'iop_theme';
const DENSITY_STORAGE_KEY = 'iop_density';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly themes = PORTAL_THEMES;
  readonly activeTheme = signal<PortalThemeId>(this.readStoredTheme());
  readonly density = signal<TableDensity>(this.readStoredDensity());

  readonly isDark = computed(() => this.activeTheme() === 'coreui-dark');
  readonly activeThemeMeta = computed(
    () => this.themes.find((t) => t.id === this.activeTheme()) ?? this.themes[0]
  );

  constructor() {
    this.applyTheme(this.activeTheme());
    this.applyDensity(this.density());
  }

  setTheme(theme: PortalThemeId): void {
    this.activeTheme.set(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
    this.applyTheme(theme);
  }

  toggleDark(): void {
    this.setTheme(this.isDark() ? 'coreui-light' : 'coreui-dark');
  }

  setDensity(density: TableDensity): void {
    this.density.set(density);
    try {
      localStorage.setItem(DENSITY_STORAGE_KEY, density);
    } catch {
      // Ignore storage failures
    }
    this.applyDensity(density);
  }

  toggleDensity(): void {
    this.setDensity(this.density() === 'comfortable' ? 'compact' : 'comfortable');
  }

  private applyTheme(theme: PortalThemeId): void {
    const docEl = document.documentElement;
    docEl.setAttribute('data-portal-theme', theme);
    docEl.setAttribute('data-bs-theme', theme === 'coreui-dark' ? 'dark' : 'light');
  }

  private applyDensity(density: TableDensity): void {
    document.documentElement.setAttribute('data-density', density);
  }

  private readStoredTheme(): PortalThemeId {
    try {
      const val = localStorage.getItem(THEME_STORAGE_KEY);
      if (
        val === 'coreui-light' ||
        val === 'coreui-dark' ||
        val === 'sakai-emerald' ||
        val === 'collegiate-navy'
      ) {
        return val;
      }
    } catch {
      // Ignore
    }
    return 'coreui-light';
  }

  private readStoredDensity(): TableDensity {
    try {
      const val = localStorage.getItem(DENSITY_STORAGE_KEY);
      if (val === 'comfortable' || val === 'compact') {
        return val;
      }
    } catch {
      // Ignore
    }
    return 'comfortable';
  }
}
