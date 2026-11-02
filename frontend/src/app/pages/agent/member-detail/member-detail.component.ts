import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../shared/components';

@Component({
  selector: 'app-agent-member-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './member-detail.component.html',
  styleUrl: './member-detail.component.css'
})
export class AgentMemberDetailComponent {
  private data = inject(MockDataService);
  private route = inject(ActivatedRoute);

  readonly member = computed(() => this.data.getMemberById(this.route.snapshot.paramMap.get('id') ?? ''));
  readonly contributions = computed(() => this.data.contributionsForMember(this.member()?.id ?? ''));
  readonly claims = computed(() => this.data.claimsForMember(this.member()?.id ?? ''));
}
