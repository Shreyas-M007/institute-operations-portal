import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';

interface NavGroup {
  heading: string;
  items: { label: string; route: string; icon: string; badge?: string }[];
}

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);

  readonly mobileOpen = input(false);
  readonly desktopHidden = input(false);
  readonly narrow = input(false);
  readonly toggleNarrow = output<void>();
  readonly closed = output<void>();

  readonly runningCount = signal<number | null>(null);

  readonly navGroups: NavGroup[] = [
    {
      heading: 'Overview',
      items: [{ label: 'Dashboard', route: '/dashboard', icon: 'bi-speedometer2' }],
    },
    {
      heading: 'Academic Masters',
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

  ngOnInit(): void {
    this.dashboardService.getSummary().subscribe({
      next: (summary) => this.runningCount.set(summary.runningBatches),
      error: () => {
        // Offline fallback
      },
    });
  }
}
