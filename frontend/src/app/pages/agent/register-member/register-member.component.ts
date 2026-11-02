import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';

@Component({
  selector: 'app-register-member',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './register-member.component.html',
  styleUrl: './register-member.component.css'
})
export class RegisterMemberComponent {
  private data = inject(MockDataService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly plans = this.data.plans;

  fullName = '';
  email = '';
  phone = '';
  idNumber = '';
  dateOfBirth = '';
  gender = '';
  maritalStatus = '';
  villageOrTown = '';
  planId = '';
  grade = '';
  mpesaCode = '';
  submitting = signal(false);

  selectedPlanRates() {
    return this.data.getPlanById(this.planId)?.gradeRates ?? [];
  }

  submit(): void {
    this.submitting.set(true);
    setTimeout(() => {
      this.submitting.set(false);
      this.notify.success(`${this.fullName} has been registered and is pending approval.`);
      this.router.navigate(['/agent/assigned-members']);
    }, 700);
  }
}
