import { Component } from '@angular/core';

interface NavGroup {
  heading: string;
  items: { label: string; route: string; icon: string }[];
}

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class NavbarComponent {
  mobileOpen = false;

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
