import { Component } from '@angular/core';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent {
  mobileOpen = false;

  readonly navItems = [
    { label: 'Dashboard', route: '/dashboard', icon: 'bi-grid-fill' },
    { label: 'Courses', route: '/courses', icon: 'bi-journal-bookmark' },
    { label: 'Trainers', route: '/trainers', icon: 'bi-person-badge' },
    { label: 'Students', route: '/students', icon: 'bi-mortarboard' },
    { label: 'Batches', route: '/batches', icon: 'bi-calendar3' },
    { label: 'Enrolments', route: '/enrolments', icon: 'bi-card-checklist' },
  ];
}
