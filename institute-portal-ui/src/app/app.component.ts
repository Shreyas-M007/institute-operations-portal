import { Component, DestroyRef, HostListener, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ThemeService } from './core/services/theme.service';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { ThemeSwitcherComponent } from './shared/components/theme-switcher/theme-switcher.component';

interface WorkspaceMeta {
  section: string;
  title: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NavbarComponent, ThemeSwitcherComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly themeService = inject(ThemeService);

  readonly mobileOpen = signal(false);
  readonly desktopHidden = signal(false);
  readonly sidebarNarrow = signal(false);
  readonly isDesktop = signal(typeof window !== 'undefined' ? window.innerWidth >= 992 : true);

  readonly context = signal<WorkspaceMeta>({
    section: 'Home',
    title: 'Dashboard',
  });

  constructor() {
    this.updateContext(this.router.url);
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((e) => this.updateContext(e.urlAfterRedirects));
  }

  @HostListener('window:resize')
  onResize(): void {
    this.isDesktop.set(window.innerWidth >= 992);
  }

  toggleSidebar(): void {
    if (this.isDesktop()) {
      this.desktopHidden.update((v) => !v);
    } else {
      this.mobileOpen.update((v) => !v);
    }
  }

  private updateContext(url: string): void {
    if (url.startsWith('/courses')) {
      this.context.set({ section: 'Academic Masters', title: 'Courses' });
    } else if (url.startsWith('/trainers')) {
      this.context.set({ section: 'Academic Masters', title: 'Trainers' });
    } else if (url.startsWith('/students')) {
      this.context.set({ section: 'Academic Masters', title: 'Students' });
    } else if (url.startsWith('/batches')) {
      this.context.set({ section: 'Operations', title: 'Batches' });
    } else if (url.startsWith('/enrolments')) {
      this.context.set({ section: 'Operations', title: 'Enrolments' });
    } else {
      this.context.set({ section: 'Home', title: 'Dashboard' });
    }
  }
}
