import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../shared/components';

const CURRENT_AGENT_ID = 'a1'; // demo stand-in for authenticated agent

interface FollowUpItem {
  memberId: string;
  memberName: string;
  memberNumber: string;
  reason: string;
  amount: number;
  dueDate: string;
  urgency: 'overdue' | 'due-soon';
}

@Component({
  selector: 'app-follow-ups',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './follow-ups.component.html',
  styleUrl: './follow-ups.component.css'
})
export class FollowUpsComponent {
  private data = inject(MockDataService);

  readonly myMembers = computed(() => this.data.membersForAgent(CURRENT_AGENT_ID));

  readonly followUps = computed<FollowUpItem[]>(() => {
    const items: FollowUpItem[] = [];
    for (const m of this.myMembers()) {
      const overdue = this.data.contributionsForMember(m.id).filter(c => c.status === 'overdue');
      for (const c of overdue) {
        items.push({ memberId: m.id, memberName: m.fullName, memberNumber: m.memberNumber, reason: `Overdue contribution — ${c.period}`, amount: c.amount, dueDate: c.dueDate, urgency: 'overdue' });
      }
      if (m.balance > 0 && !overdue.length) {
        items.push({ memberId: m.id, memberName: m.fullName, memberNumber: m.memberNumber, reason: 'Outstanding balance', amount: m.balance, dueDate: '—', urgency: 'due-soon' });
      }
      if (m.status === 'pending') {
        items.push({ memberId: m.id, memberName: m.fullName, memberNumber: m.memberNumber, reason: 'Registration pending approval', amount: 0, dueDate: '—', urgency: 'due-soon' });
      }
    }
    return items;
  });

  readonly overdueCount = computed(() => this.followUps().filter(f => f.urgency === 'overdue').length);
}
