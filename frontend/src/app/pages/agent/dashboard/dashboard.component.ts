import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AgentService } from '../../../core/services/agent.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { StatCardComponent, PageHeaderComponent, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent } from '../../../shared/components';
import { AgentStats, Member } from '../../../core/models';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatCardComponent, PageHeaderComponent, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class AgentDashboardComponent {
  private svc = inject(AgentService);
  private notify = inject(NotificationService);
  readonly user = inject(AuthService).currentUser;

  readonly stats = signal<AgentStats | null>(null);
  readonly myMembers = signal<Member[]>([]);
  readonly loading = signal(true);

  readonly pendingMembers = computed(() => this.myMembers().filter(m => m.status === 'pending'));
  readonly recentMembers = computed(() => this.myMembers().slice(0, 5));

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [stats, members] = await Promise.all([this.svc.stats(), this.svc.members()]);
      this.stats.set(stats);
      this.myMembers.set(members);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
