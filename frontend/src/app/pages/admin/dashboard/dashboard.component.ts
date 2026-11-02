import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatCardComponent, StatusBadgeComponent } from '../../../shared/components';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatCardComponent, StatusBadgeComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class AdminDashboardComponent {
  private data = inject(MockDataService);

  readonly totalMembers = computed(() => this.data.members.length);
  readonly activeMembers = computed(() => this.data.members.filter(m => m.status === 'active').length);
  readonly totalAgents = computed(() => this.data.agents.length);
  readonly totalCollected = computed(() => this.data.payments.filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0));
  readonly pendingClaims = computed(() => this.data.claims.filter(c => c.status === 'submitted' || c.status === 'under_review').length);
  readonly pendingPayments = computed(() => this.data.payments.filter(p => p.status === 'pending').length);

  readonly recentClaims = computed(() => [...this.data.claims].sort((a, b) => b.submittedDate.localeCompare(a.submittedDate)).slice(0, 5));
  readonly recentActivity = computed(() => [...this.data.auditLog].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 6));
}
