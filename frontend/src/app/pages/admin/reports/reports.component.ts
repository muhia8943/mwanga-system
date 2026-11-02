import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatCardComponent } from '../../../shared/components';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, StatCardComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css'
})
export class ReportsComponent {
  private data = inject(MockDataService);

  readonly totalCollected = computed(() => this.data.payments.filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0));
  readonly totalPaidClaims = computed(() => this.data.claims.filter(c => c.status === 'paid').reduce((s, c) => s + (c.amountApproved ?? 0), 0));
  readonly netPosition = computed(() => this.totalCollected() - this.totalPaidClaims());

  readonly byPlan = computed(() => this.data.plans.map(p => ({
    name: p.name,
    members: this.data.members.filter(m => m.planId === p.id).length
  })));

  readonly byRegion = computed(() => {
    const map = new Map<string, number>();
    for (const m of this.data.members) map.set(m.villageOrTown, (map.get(m.villageOrTown) ?? 0) + 1);
    return Array.from(map.entries()).map(([region, count]) => ({ region, count }));
  });

  readonly byAgent = computed(() => this.data.agents.map(a => ({ name: a.fullName, collected: a.totalCollected, members: a.assignedMemberCount, score: a.performanceScore })));

  readonly maxByPlan = computed(() => Math.max(1, ...this.byPlan().map(p => p.members)));
  readonly maxByRegion = computed(() => Math.max(1, ...this.byRegion().map(r => r.count)));

  exportCsv(): void {
    const rows = [['Member Number', 'Name', 'Plan', 'Grade', 'Status', 'Balance']];
    for (const m of this.data.members) rows.push([m.memberNumber, m.fullName, m.planName, m.grade, m.status, String(m.balance)]);
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mwanga-members-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
