import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../shared/components';

const CURRENT_AGENT_ID = 'a1'; // demo stand-in for authenticated agent

@Component({
  selector: 'app-agent-claims-submission',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './claims-submission.component.html',
  styleUrl: './claims-submission.component.css'
})
export class ClaimsSubmissionComponent {
  private data = inject(MockDataService);
  private notify = inject(NotificationService);

  readonly showForm = signal(false);
  readonly myMembers = computed(() => this.data.membersForAgent(CURRENT_AGENT_ID));
  readonly myClaims = computed(() =>
    this.data.claims.filter(c => c.submittedByAgentId === CURRENT_AGENT_ID)
      .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate))
  );

  form = { memberId: '', type: 'afya' as 'afya' | 'farewell', description: '', amountRequested: 0 };

  submitClaim(): void {
    if (!this.form.memberId || !this.form.description || !this.form.amountRequested) {
      this.notify.error('Fill in all required fields.');
      return;
    }
    const member = this.data.getMemberById(this.form.memberId);
    const claimNumber = 'CLM-2026-' + String(Math.floor(Math.random() * 900) + 100);
    this.data.claims.unshift({
      id: 'cl' + Math.floor(Math.random() * 100000),
      claimNumber,
      memberId: this.form.memberId,
      memberName: member?.fullName ?? '',
      type: this.form.type,
      description: this.form.description,
      amountRequested: this.form.amountRequested,
      status: 'submitted',
      submittedDate: new Date().toISOString().slice(0, 10),
      submittedByAgentId: CURRENT_AGENT_ID,
      documents: []
    });
    this.notify.success(`Claim ${claimNumber} submitted for review.`);
    this.form = { memberId: '', type: 'afya', description: '', amountRequested: 0 };
    this.showForm.set(false);
  }
}
