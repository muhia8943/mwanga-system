import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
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

  submit(): void {
    this.errorMessage.set('');
    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }
    this.submitting.set(true);
    // Demo-only: in a real system this posts to a backend and creates a pending account.
    setTimeout(() => {
      this.submitting.set(false);
      this.notify.success('Registration submitted. You can now sign in with the demo account.');
      this.router.navigate(['/auth/login']);
    }, 600);
  }
}
