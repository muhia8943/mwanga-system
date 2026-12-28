import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatCardComponent, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent } from '../../../shared/components';
import { AdminOverview, AuditLogEntry, Claim } from '../../../core/models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatCardComponent, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class AdminDashboardComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);

  readonly loading = signal(true);
  readonly overview = signal<AdminOverview | null>(null);
  readonly recentClaims = signal<Claim[]>([]);
  readonly recentActivity = signal<AuditLogEntry[]>([]);

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [o, c, a] = await Promise.all([this.admin.overview(), this.admin.recentClaims(5), this.admin.recentActivity(6)]);
      this.overview.set(o); this.recentClaims.set(c); this.recentActivity.set(a);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
