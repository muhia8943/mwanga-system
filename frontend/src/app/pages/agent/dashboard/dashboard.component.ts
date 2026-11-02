import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { StatCardComponent, PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components';

const CURRENT_AGENT_ID = 'a1';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatCardComponent, PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class AgentDashboardComponent {
  private data = inject(MockDataService);

  readonly agent = computed(() => this.data.getAgentById(CURRENT_AGENT_ID));
  readonly totalCollected = computed(() => this.agent()?.totalCollected ?? 0);
  readonly myMembers = computed(() => this.data.membersForAgent(CURRENT_AGENT_ID));
  readonly pendingMembers = computed(() => this.myMembers().filter(m => m.status === 'pending'));
  readonly recentMembers = computed(() => this.myMembers().slice(0, 5));
}
