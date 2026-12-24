import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MemberService } from '../../../core/services/member.service';
import { ContributionService } from '../../../core/services/contribution.service';
import { ClaimService } from '../../../core/services/claim.service';
import { NotificationService } from '../../../core/services/notification.service';
import { StatCardComponent, PageHeaderComponent, StatusBadgeComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Claim, Contribution } from '../../../core/models';

@Component({
  selector: 'app-member-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, StatCardComponent, PageHeaderComponent, StatusBadgeComponent, LoadingSpinnerComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class MemberDashboardComponent {
  private members = inject(MemberService);
  private contributionSvc = inject(ContributionService);
  private claimSvc = inject(ClaimService);
  private notify = inject(NotificationService);

  readonly member = this.members.member;
  readonly contributions = signal<Contribution[]>([]);
  readonly claims = signal<Claim[]>([]);
  readonly loading = signal(true);

  readonly nextDue = computed<Contribution | undefined>(() =>
    this.contributions()
      .filter(c => c.status !== 'paid')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  );
  readonly activeClaims = computed(() => this.claims().filter(c => c.status !== 'rejected' && c.status !== 'paid').length);
  readonly recentClaims = computed(() => this.claims().slice(0, 3));

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      await this.members.load();
      const [contributions, claims] = await Promise.all([this.contributionSvc.list(), this.claimSvc.list()]);
      this.contributions.set(contributions);
      this.claims.set(claims);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
