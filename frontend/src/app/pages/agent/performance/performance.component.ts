import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatCardComponent } from '../../../shared/components';

const CURRENT_AGENT_ID = 'a1'; // demo stand-in for authenticated agent

@Component({
  selector: 'app-performance',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, StatCardComponent],
  templateUrl: './performance.component.html',
  styleUrl: './performance.component.css'
})
export class PerformanceComponent {
  private data = inject(MockDataService);

  readonly agent = computed(() => this.data.getAgentById(CURRENT_AGENT_ID));
  readonly myMembers = computed(() => this.data.membersForAgent(CURRENT_AGENT_ID));
  readonly activeMembers = computed(() => this.myMembers().filter(m => m.status === 'active').length);
  readonly myClaims = computed(() => this.data.claims.filter(c => c.submittedByAgentId === CURRENT_AGENT_ID));
  readonly myPayments = computed(() => this.data.payments.filter(p => p.recordedByAgentId === CURRENT_AGENT_ID));
  readonly totalCollected = computed(() => this.myPayments().filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0));

  readonly scoreBreakdown = computed(() => [
    { label: 'Membership Growth', value: Math.min(100, this.myMembers().length * 4) },
    { label: 'Collection Rate', value: this.agent()?.performanceScore ?? 0 },
    { label: 'Claims Turnaround', value: 88 },
    { label: 'Member Retention', value: this.activeMembers() && this.myMembers().length ? Math.round((this.activeMembers() / this.myMembers().length) * 100) : 0 },
  ]);
}
