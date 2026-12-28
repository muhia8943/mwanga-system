import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatCardComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent, ConfirmDialogComponent } from '../../../shared/components';
import { AdminAgent, Member } from '../../../core/models';

@Component({
  selector: 'app-agent-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, StatCardComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent, ConfirmDialogComponent],
  templateUrl: './agent-detail.component.html',
  styleUrl: './agent-detail.component.css'
})
export class AgentDetailComponent {
  private admin = inject(AdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notify = inject(NotificationService);

  readonly agentId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly agent = signal<AdminAgent | null>(null);
  readonly members = signal<Member[]>([]);
  readonly confirmRemove = signal(false);
  region = '';

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [a, m] = await Promise.all([this.admin.agent(this.agentId), this.admin.agentMembers(this.agentId)]);
      this.agent.set(a); this.members.set(m); this.region = a?.region ?? '';
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  private async run(work: () => Promise<void>, okMessage: string): Promise<void> {
    this.busy.set(true);
    try { await work(); this.notify.success(okMessage); }
    catch (e: any) { this.notify.error(e.message); }
    finally { this.busy.set(false); }
  }

  async saveRegion(): Promise<void> {
    await this.run(async () => { await this.admin.setAgentRegion(this.agentId, this.region); this.agent.set(await this.admin.agent(this.agentId)); }, 'Region saved.');
  }

  async toggleActive(): Promise<void> {
    const a = this.agent();
    if (!a) return;
    await this.run(async () => { await this.admin.setAgentActive(a.id, !a.isActive); this.agent.set(await this.admin.agent(a.id)); },
      a.isActive ? 'Agent deactivated. They can no longer use the agent portal.' : 'Agent reactivated.');
  }

  async removeAgent(): Promise<void> {
    this.confirmRemove.set(false);
    this.busy.set(true);
    try {
      await this.admin.demoteAgent(this.agentId);
      this.notify.success('Agent role removed. Their members are now unassigned.');
      this.router.navigate(['/admin/agents']);
    } catch (e: any) {
      this.notify.error(e.message);
      this.busy.set(false);
    }
  }
}
