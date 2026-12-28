import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatCardComponent, LoadingSpinnerComponent, EmptyStateComponent } from '../../../shared/components';
import { AdminAgent, AdminOverview } from '../../../core/models';

/** Quotes a CSV cell and neutralises spreadsheet formulas (=, +, -, @) so exported names cannot run code in Excel. */
function csvCell(v: string | number): string {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, StatCardComponent, LoadingSpinnerComponent, EmptyStateComponent],
  templateUrl: './reports.component.html',
  styleUrl: './reports.component.css'
})
export class ReportsComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);

  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly overview = signal<AdminOverview | null>(null);
  readonly byPlan = signal<{ name: string; members: number }[]>([]);
  readonly byRegion = signal<{ region: string; count: number }[]>([]);
  readonly byAgent = signal<AdminAgent[]>([]);

  readonly netPosition = computed(() => (this.overview()?.totalCollected ?? 0) - (this.overview()?.claimsPaidOut ?? 0));
  readonly maxByPlan = computed(() => Math.max(1, ...this.byPlan().map(p => p.members)));
  readonly maxByRegion = computed(() => Math.max(1, ...this.byRegion().map(r => r.count)));

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [o, p, t, a] = await Promise.all([this.admin.overview(), this.admin.membersByPlan(), this.admin.membersByTown(), this.admin.agents()]);
      this.overview.set(o); this.byPlan.set(p); this.byAgent.set(a);
      this.byRegion.set(t.map(x => ({ region: x.town, count: x.members })));
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  async exportCsv(): Promise<void> {
    this.exporting.set(true);
    try {
      const members = await this.admin.allMembersForExport();
      const rows: (string | number)[][] = [['Member Number', 'Name', 'Phone', 'Email', 'Plan', 'Grade', 'Status', 'Balance (Ksh)', 'Joined']];
      for (const m of members) rows.push([m.memberNumber, m.fullName, m.phone, m.email, m.planName, m.grade, m.status, m.balance, m.joinedDate]);
      const csv = rows.map(r => r.map(csvCell).join(',')).join('\r\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mwanga-members-report.csv';
      a.click();
      URL.revokeObjectURL(url);
      this.notify.success(`Exported ${members.length} members.`);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.exporting.set(false);
    }
  }
}
