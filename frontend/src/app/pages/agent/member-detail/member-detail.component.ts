import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { AgentService } from '../../../core/services/agent.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Claim, Contribution, Member } from '../../../core/models';

@Component({
  selector: 'app-agent-member-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './member-detail.component.html',
  styleUrl: './member-detail.component.css'
})
export class AgentMemberDetailComponent {
  private svc = inject(AgentService);
  private route = inject(ActivatedRoute);
  private notify = inject(NotificationService);

  readonly member = signal<Member | null>(null);
  readonly contributions = signal<Contribution[]>([]);
  readonly claims = signal<Claim[]>([]);
  readonly loading = signal(true);

  constructor() { this.load(); }

  private async load(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    try {
      const m = await this.svc.member(id);
      this.member.set(m);
      if (m) {
        const [contributions, claims] = await Promise.all([this.svc.contributionsFor(m.id), this.svc.claimsFor(m.id)]);
        this.contributions.set(contributions);
        this.claims.set(claims);
      }
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
