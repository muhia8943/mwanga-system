import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private auth = inject(AuthService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  email = '';
  password = '';
  errorMessage = signal('');
  submitting = signal(false);

  submit(): void {
    this.errorMessage.set('');
    this.submitting.set(true);
    const result = this.auth.login(this.email.trim(), this.password);
    this.submitting.set(false);

    if (!result.success) {
      this.errorMessage.set(result.message ?? 'Unable to log in.');
      return;
    }
    const role = this.auth.role()!;
    this.notify.success(`Welcome back, ${this.auth.currentUser()?.fullName ?? ''}.`);
    this.router.navigate([this.auth.homeRouteFor(role)]);
  }

  fillDemo(role: 'member' | 'agent' | 'admin'): void {
    const map: Record<string, string> = {
      member: 'member@mwanga.test',
      agent: 'agent@mwanga.test',
      admin: 'admin@mwanga.test'
    };
    this.email = map[role];
    this.password = 'password';
  }
}
