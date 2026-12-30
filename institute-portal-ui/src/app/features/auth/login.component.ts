import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { parseApiError } from '../../core/models/api-error.model';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  mode: 'login' | 'register' = 'login';
  fullName = '';
  email = '';
  password = '';
  loading = false;
  errorMessage: string | null = null;

  constructor(private auth: AuthService, private router: Router) {
    if (this.auth.isLoggedIn) {
      this.router.navigate(['/dashboard']);
    }
  }

  switchMode(mode: 'login' | 'register'): void {
    this.mode = mode;
    this.errorMessage = null;
  }

  submit(): void {
    this.errorMessage = null;
    if (!this.email.trim() || !this.password) {
      this.errorMessage = 'Please enter your email and password.';
      return;
    }
    if (this.mode === 'register' && !this.fullName.trim()) {
      this.errorMessage = 'Please enter your full name.';
      return;
    }

    this.loading = true;
    const req$ =
      this.mode === 'login'
        ? this.auth.login(this.email.trim(), this.password)
        : this.auth.register(this.fullName.trim(), this.email.trim(), this.password);

    req$.subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = parseApiError(err, 'Authentication failed. Please try again.').message;
      },
    });
  }
}
