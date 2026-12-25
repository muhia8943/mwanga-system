import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AgentService } from '../../../core/services/agent.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatCardComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { AgentStats } from '../../../core/models';

@Component({
  selector: 'app-performance',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, StatCardComponent, LoadingSpinnerComponent],
  templateUrl: './performance.component.html',
  styleUrl: './performance.component.css'
})
export class PerformanceComponent {
  private svc = inject(AgentService);
  private notify = inject(NotificationService);

  readonly stats = signal<AgentStats | null>(null);
  readonly loading = signal(true);

  readonly claimsResolvedRate = computed(() => {
    const s = this.stats();
    return s && s.claimsFiled > 0 ? Math.round((100 * s.claimsResolved) / s.claimsFiled) : 0;
  });

  /** Score = 60% collection rate + 40% member retention (calculated in the database). */
  readonly breakdown = computed(() => {
    const s = this.stats();
    return [
      { label: 'Collection Rate', value: s?.collectionRate ?? 0, note: 'Contributions paid vs due' },
      { label: 'Member Retention', value: s?.retentionRate ?? 0, note: 'Members still active' },
      { label: 'Claims Resolved', value: this.claimsResolvedRate(), note: 'Claims you filed that have a decision' },
    ];
  });

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.stats.set(await this.svc.stats());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
