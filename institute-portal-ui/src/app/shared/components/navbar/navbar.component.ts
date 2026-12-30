import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, AuthUser } from '../../../core/services/auth.service';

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

  constructor(private auth: AuthService, private router: Router) {}

  get currentUser(): AuthUser | null {
    return this.auth.currentUser;
  }

  signOut(): void {
    this.mobileOpen = false;
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
