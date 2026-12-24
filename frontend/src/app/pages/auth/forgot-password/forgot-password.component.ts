import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css'
})
export class ForgotPasswordComponent {
  private auth = inject(AuthService);

  email = '';
  submitted = signal(false);
  submitting = signal(false);
  errorMessage = signal('');

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.submitting.set(true);
    const result = await this.auth.requestPasswordReset(this.email.trim());
    this.submitting.set(false);
    if (!result.success) {
      this.errorMessage.set(result.message ?? 'Could not send the reset link.');
      return;
    }
    this.submitted.set(true);
  }
}
