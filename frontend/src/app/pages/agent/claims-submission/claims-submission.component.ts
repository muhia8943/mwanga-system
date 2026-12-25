import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentService } from '../../../core/services/agent.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Claim, ClaimType, Member } from '../../../core/models';

@Component({
  selector: 'app-agent-claims-submission',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './claims-submission.component.html',
  styleUrl: './claims-submission.component.css'
})
export class ClaimsSubmissionComponent {
  private svc = inject(AgentService);
  private notify = inject(NotificationService);

  readonly showForm = signal(false);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly myMembers = signal<Member[]>([]);
  readonly myClaims = signal<Claim[]>([]);

  form = { memberId: '', type: 'afya' as ClaimType, description: '', amountRequested: null as number | null };

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [members, claims] = await Promise.all([this.svc.members(), this.svc.claims()]);
      this.myMembers.set(members);
      this.myClaims.set(claims);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  async submitClaim(): Promise<void> {
    if (!this.form.memberId || !this.form.description.trim() || !this.form.amountRequested || this.form.amountRequested <= 0) {
      this.notify.error('Fill in all required fields.');
      return;
    }
    this.saving.set(true);
    try {
      const claimNumber = await this.svc.submitClaim({
        memberId: this.form.memberId, type: this.form.type,
        description: this.form.description, amountRequested: this.form.amountRequested,
      });
      this.notify.success(`Claim ${claimNumber} submitted for review.`);
      this.form = { memberId: '', type: 'afya', description: '', amountRequested: null };
      this.showForm.set(false);
      this.myClaims.set(await this.svc.claims());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }
}
