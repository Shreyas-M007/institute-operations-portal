import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavGroup {
  heading: string;
  items: { label: string; route: string; icon: string }[];
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="mobile-topbar d-lg-none">
      <div class="d-flex align-items-center gap-2">
        <button
          type="button"
          class="menu-toggle"
          [attr.aria-expanded]="mobileOpen()"
          aria-controls="portal-sidebar"
          aria-label="Toggle navigation menu"
          (click)="mobileOpen.set(!mobileOpen())"
        >
          <i class="bi bi-list" aria-hidden="true"></i>
        </button>
        <a routerLink="/dashboard" class="mobile-brand">
          <span class="brand-mark-sm">IOP</span>
          <span>Institute Portal</span>
        </a>
      </div>
      <a routerLink="/enrolments/new" class="btn btn-sm btn-brand">
        <i class="bi bi-plus-lg" aria-hidden="true"></i> Enrol
      </a>
    </header>

    @if (mobileOpen()) {
      <div class="sidebar-backdrop d-lg-none" (click)="mobileOpen.set(false)"></div>
    }

    <aside id="portal-sidebar" class="sidebar" [class.open]="mobileOpen()" aria-label="Primary navigation">
      <a routerLink="/dashboard" class="sidebar-brand" (click)="mobileOpen.set(false)">
        <div class="brand-badge">
          <span>IOP</span>
          <span class="brand-dot" aria-hidden="true"></span>
        </div>
        <div>
          <div class="brand-title">Institute Portal</div>
          <div class="brand-sub">Academic Operations</div>
        </div>
      </a>

      <nav class="sidebar-nav">
        @for (group of navGroups; track group.heading) {
          <div class="nav-group">
            <div class="nav-section-label">{{ group.heading }}</div>
            @for (item of group.items; track item.route) {
              <a
                [routerLink]="item.route"
                routerLinkActive="active"
                class="nav-link-item"
                (click)="mobileOpen.set(false)"
              >
                <i [class]="'bi ' + item.icon + ' nav-icon'" aria-hidden="true"></i>
                <span>{{ item.label }}</span>
              </a>
            }
          </div>
        }
      </nav>

      <div class="sidebar-footer">
        <a
          routerLink="/enrolments/new"
          class="btn btn-brand w-100"
          (click)="mobileOpen.set(false)"
        >
          <i class="bi bi-person-plus" aria-hidden="true"></i> Enrol Student
        </a>
        <a
          routerLink="/batches/new"
          class="btn btn-soft btn-sm w-100 mt-2"
          (click)="mobileOpen.set(false)"
        >
          <i class="bi bi-calendar-plus" aria-hidden="true"></i> Schedule Batch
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
        height: 60px;
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(10px);
        color: var(--ink-primary);
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 1rem;
        z-index: 1030;
        border-bottom: 1px solid var(--border-default);
      }
      .menu-toggle {
        background: var(--bg-surface);
        border: 1px solid var(--border-default);
        color: var(--ink-primary);
        border-radius: 8px;
        width: 38px;
        height: 38px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 1.2rem;
      }
      .mobile-brand {
        color: var(--ink-primary);
        text-decoration: none;
        font-weight: 700;
        font-size: 0.95rem;
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
      }
      .brand-mark-sm {
        background: var(--ink-primary);
        color: #ffffff;
        font-size: 0.7rem;
        font-weight: 800;
        padding: 0.22rem 0.45rem;
        border-radius: 6px;
        letter-spacing: 0.03em;
      }
      .sidebar-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(17, 19, 21, 0.45);
        backdrop-filter: blur(2px);
        z-index: 1035;
      }
      .sidebar {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        width: 256px;
        background: var(--bg-surface);
        border-right: 1px solid var(--border-default);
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
        padding: 0.25rem 0.5rem 1.15rem;
        border-bottom: 1px solid var(--border-default);
        text-decoration: none;
      }
      .brand-badge {
        position: relative;
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: var(--ink-primary);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 0.8rem;
        letter-spacing: 0.03em;
      }
      .brand-dot {
        position: absolute;
        top: -2px;
        right: -2px;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: var(--accent);
        border: 2px solid #ffffff;
      }
      .brand-title {
        font-weight: 800;
        color: var(--ink-primary);
        font-size: 0.96rem;
        letter-spacing: -0.02em;
        line-height: 1.2;
      }
      .brand-sub {
        font-size: 0.74rem;
        color: var(--ink-muted);
      }
      .sidebar-nav {
        flex: 1;
        padding: 1rem 0;
        display: flex;
        flex-direction: column;
        gap: 1.1rem;
        overflow-y: auto;
      }
      .nav-group {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }
      .nav-section-label {
        font-size: 0.68rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: var(--ink-muted);
        font-weight: 700;
        padding: 0 0.7rem 0.3rem;
      }
      .nav-link-item {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        padding: 0.56rem 0.75rem;
        border-radius: 9px;
        color: var(--ink-secondary);
        text-decoration: none;
        font-weight: 500;
        font-size: 0.89rem;
        transition: background-color 0.14s ease, color 0.14s ease;
      }
      .nav-icon {
        font-size: 0.98rem;
        opacity: 0.8;
      }
      .nav-link-item:hover {
        background: var(--bg-hover);
        color: var(--ink-primary);
      }
      .nav-link-item.active {
        background: var(--accent-soft);
        color: var(--accent);
        font-weight: 700;
      }
      .nav-link-item.active .nav-icon {
        opacity: 1;
        color: var(--accent);
      }
      .sidebar-footer {
        padding-top: 1rem;
        border-top: 1px solid var(--border-default);
      }
    `,
  ],
})
export class Navbar {
  readonly mobileOpen = signal(false);

  readonly navGroups: NavGroup[] = [
    {
      heading: 'Overview',
      items: [{ label: 'Dashboard', route: '/dashboard', icon: 'bi-grid-1x2' }],
    },
    {
      heading: 'Masters',
      items: [
        { label: 'Courses', route: '/courses', icon: 'bi-journal-code' },
        { label: 'Trainers', route: '/trainers', icon: 'bi-person-workspace' },
        { label: 'Students', route: '/students', icon: 'bi-mortarboard' },
      ],
    },
    {
      heading: 'Operations',
      items: [
        { label: 'Batches', route: '/batches', icon: 'bi-calendar3' },
        { label: 'Enrolments', route: '/enrolments', icon: 'bi-person-check' },
      ],
    },
  ];
}
