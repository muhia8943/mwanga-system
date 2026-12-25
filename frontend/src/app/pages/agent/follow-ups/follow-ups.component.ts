import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AgentService, FollowUpItem } from '../../../core/services/agent.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';

@Component({
  selector: 'app-follow-ups',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './follow-ups.component.html',
  styleUrl: './follow-ups.component.css'
})
export class FollowUpsComponent {
  private svc = inject(AgentService);
  private notify = inject(NotificationService);

  readonly followUps = signal<FollowUpItem[]>([]);
  readonly loading = signal(true);
  readonly overdueCount = computed(() => this.followUps().filter(f => f.urgency === 'overdue').length);

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.followUps.set(await this.svc.followUps());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
