import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { StatCardComponent, PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components';

// NOTE: In this demo frontend, the signed-in member's record is fixed to
// 'm1' since there is no backend to resolve the authenticated user to a
// specific Member record. Swap this for the real lookup once an API exists.
const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-member-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatCardComponent, PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class MemberDashboardComponent {
  private data = inject(MockDataService);

  readonly member = computed(() => this.data.getMemberById(CURRENT_MEMBER_ID));
  readonly contributions = computed(() => this.data.contributionsForMember(CURRENT_MEMBER_ID));
  readonly claims = computed(() => this.data.claimsForMember(CURRENT_MEMBER_ID));
  readonly plan = computed(() => this.data.getPlanById(this.member()?.planId ?? ''));

  readonly nextDue = computed(() =>
    this.contributions().find(c => c.status === 'due' || c.status === 'overdue')
  );

  readonly recentClaims = computed(() => this.claims().slice(0, 3));
}
