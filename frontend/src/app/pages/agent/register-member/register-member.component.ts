import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AgentService } from '../../../core/services/agent.service';
import { PlanService } from '../../../core/services/plan.service';
import { SettingsService } from '../../../core/services/settings.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';
import { Plan } from '../../../core/models';

@Component({
  selector: 'app-register-member',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './register-member.component.html',
  styleUrl: './register-member.component.css'
})
export class RegisterMemberComponent {
  private agent = inject(AgentService);
  private planSvc = inject(PlanService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  private settings = inject(SettingsService);
  readonly plans = signal<Plan[]>([]);
  readonly registrationFee = signal(200);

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

  constructor() {
    this.planSvc.list().then(p => this.plans.set(p)).catch(e => this.notify.error(e.message));
    this.settings.load().then(s => this.registrationFee.set(s.registration_fee)).catch(() => { /* keep the default label */ });
  }

  selectedPlanRates() {
    return this.plans().find(p => p.id === this.planId)?.gradeRates ?? [];
  }

  onPlanChange(): void {
    this.grade = ''; // grades belong to a plan, so clear the old choice
  }

  async submit(): Promise<void> {
    this.submitting.set(true);
    try {
      await this.agent.registerMember({
        fullName: this.fullName, phone: this.phone, idNumber: this.idNumber, dateOfBirth: this.dateOfBirth,
        gender: this.gender, planId: this.planId, grade: this.grade, mpesaCode: this.mpesaCode,
        email: this.email, maritalStatus: this.maritalStatus, villageOrTown: this.villageOrTown,
      });
      this.notify.success(`${this.fullName} has been registered and is pending approval.`);
      this.router.navigate(['/agent/assigned-members']);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.submitting.set(false);
    }
  }
}
