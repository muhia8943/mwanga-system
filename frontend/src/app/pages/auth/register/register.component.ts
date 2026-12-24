import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  fullName = '';
  email = '';
  phone = '';
  idNumber = '';
  password = '';
  confirmPassword = '';
  submitting = signal(false);
  errorMessage = signal('');
  checkEmail = signal(false);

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
    const result = await this.auth.register({
      fullName: this.fullName.trim(), email: this.email.trim(), phone: this.phone.trim(),
      idNumber: this.idNumber.trim(), password: this.password,
    });
    this.submitting.set(false);

    if (!result.success) {
      this.errorMessage.set(result.message ?? 'Could not create your account.');
      return;
    }
    if (result.needsConfirmation) {
      this.checkEmail.set(true); // Supabase emailed a confirmation link
      return;
    }
    this.notify.success('Account created. Welcome to Mwanga Comforts.');
    this.router.navigate(['/member/dashboard']);
  }
}
