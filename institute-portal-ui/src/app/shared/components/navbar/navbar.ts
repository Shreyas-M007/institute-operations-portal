import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: string;
  exact?: boolean;
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="mobile-topbar d-lg-none">
      <button
        type="button"
        class="menu-toggle"
        [attr.aria-expanded]="mobileOpen()"
        aria-controls="portal-sidebar"
        aria-label="Toggle navigation menu"
        (click)="mobileOpen.set(!mobileOpen())"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 6h18M3 12h18M3 18h18" stroke-linecap="round" />
        </svg>
      </button>
      <a routerLink="/dashboard" class="mobile-brand">Institute Ops Portal</a>
      <a routerLink="/enrolments/new" class="btn btn-sm btn-brand">+ Enrol</a>
    </header>

    @if (mobileOpen()) {
      <div class="sidebar-backdrop d-lg-none" (click)="mobileOpen.set(false)"></div>
    }

    <aside id="portal-sidebar" class="sidebar" [class.open]="mobileOpen()" aria-label="Primary navigation">
      <div class="sidebar-brand">
        <div class="brand-badge">IOP</div>
        <div>
          <div class="brand-title">Institute Portal</div>
          <div class="brand-sub">Training Operations</div>
        </div>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-section-label">Operations</div>
        @for (item of navItems; track item.route) {
          <a
            [routerLink]="item.route"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: !!item.exact }"
            class="nav-link-item"
            (click)="mobileOpen.set(false)"
          >
            <span>{{ item.label }}</span>
          </a>
        }
      </nav>

      <div class="sidebar-footer">
        <a
          routerLink="/enrolments/new"
          class="btn btn-brand w-100"
          (click)="mobileOpen.set(false)"
        >
          + Enrol Student
        </a>
        <a
          routerLink="/batches/new"
          class="btn btn-outline-light btn-sm w-100 mt-2"
          (click)="mobileOpen.set(false)"
        >
          + Schedule Batch
        </a>
      </div>
    </aside>
  `,
  styles: [
    `
      .mobile-topbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 58px;
        background: var(--bg-sidebar);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 1rem;
        z-index: 1030;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .menu-toggle {
        background: transparent;
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #ffffff;
        border-radius: 6px;
        width: 38px;
        height: 38px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .mobile-brand {
        color: #ffffff;
        text-decoration: none;
        font-weight: 700;
        font-size: 0.98rem;
      }
      .sidebar-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.5);
        z-index: 1035;
      }
      .sidebar {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        width: 256px;
        background: var(--bg-sidebar);
        color: #e2e8f0;
        display: flex;
        flex-direction: column;
        padding: 1.25rem 0.9rem;
        z-index: 1040;
        transition: transform 0.2s ease;
      }
      @media (max-width: 991.98px) {
        .sidebar {
          transform: translateX(-100%);
        }
        .sidebar.open {
          transform: translateX(0);
        }
      }
      .sidebar-brand {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.25rem 0.5rem 1.25rem;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .brand-badge {
        width: 36px;
        height: 36px;
        border-radius: 9px;
        background: var(--accent-primary);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 0.85rem;
        letter-spacing: 0.03em;
      }
      .brand-title {
        font-weight: 700;
        color: #ffffff;
        font-size: 0.98rem;
        line-height: 1.2;
      }
      .brand-sub {
        font-size: 0.75rem;
        color: #94a3b8;
      }
      .sidebar-nav {
        flex: 1;
        padding: 1rem 0;
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }
      .nav-section-label {
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #64748b;
        font-weight: 700;
        padding: 0.25rem 0.75rem 0.45rem;
      }
      .nav-link-item {
        display: flex;
        align-items: center;
        padding: 0.62rem 0.85rem;
        border-radius: 8px;
        color: #cbd5e1;
        text-decoration: none;
        font-weight: 500;
        font-size: 0.92rem;
        transition: background-color 0.15s ease, color 0.15s ease;
      }
      .nav-link-item:hover {
        background: var(--bg-sidebar-hover);
        color: #ffffff;
      }
      .nav-link-item.active {
        background: rgba(15, 118, 110, 0.22);
        color: #5eead4;
        font-weight: 600;
        box-shadow: inset 3px 0 0 #14b8a6;
      }
      .sidebar-footer {
        padding-top: 1rem;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
    `,
  ],
})
export class Navbar {
  readonly mobileOpen = signal(false);

  readonly navItems: NavItem[] = [
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Courses', route: '/courses' },
    { label: 'Trainers', route: '/trainers' },
    { label: 'Students', route: '/students' },
    { label: 'Batches', route: '/batches' },
    { label: 'Enrolments', route: '/enrolments' },
  ];
}
