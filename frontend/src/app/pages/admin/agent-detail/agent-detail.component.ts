import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatCardComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../shared/components';

@Component({
  selector: 'app-agent-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatCardComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './agent-detail.component.html',
  styleUrl: './agent-detail.component.css'
})
export class AgentDetailComponent {
  private data = inject(MockDataService);
  private route = inject(ActivatedRoute);

  readonly agentId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly agent = computed(() => this.data.getAgentById(this.agentId));
  readonly members = computed(() => this.data.membersForAgent(this.agentId));
  readonly claims = computed(() => this.data.claims.filter(c => c.submittedByAgentId === this.agentId));
  readonly payments = computed(() => this.data.payments.filter(p => p.recordedByAgentId === this.agentId));
}
