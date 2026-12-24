import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.css'
})
export class ResetPasswordComponent {
  private auth = inject(AuthService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  password = '';
  confirmPassword = '';
  errorMessage = signal('');
  submitting = signal(false);

  async submit(): Promise<void> {
    this.errorMessage.set('');
    if (this.password.length < 8) {
      this.errorMessage.set('Password must be at least 8 characters.');
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }
    this.submitting.set(true);
    // Works only when the page was opened from the emailed reset link (that link signs the user in temporarily).
    const result = await this.auth.updatePassword(this.password);
    this.submitting.set(false);
    if (!result.success) {
      this.errorMessage.set(result.message ?? 'Could not update your password. Open the link from your email again.');
      return;
    }
    this.notify.success('Password updated. Please sign in with your new password.');
    this.router.navigate(['/auth/login']);
  }
}
