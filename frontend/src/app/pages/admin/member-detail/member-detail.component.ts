import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent } from '../../../shared/components';
import { MemberStatus } from '../../../core/models';

@Component({
  selector: 'app-admin-member-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent],
  templateUrl: './member-detail.component.html',
  styleUrl: './member-detail.component.css'
})
export class AdminMemberDetailComponent {
  private data = inject(MockDataService);
  private route = inject(ActivatedRoute);
  private notify = inject(NotificationService);

  readonly memberId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly member = computed(() => this.data.getMemberById(this.memberId));
  readonly agent = computed(() => this.data.getAgentById(this.member()?.registeredByAgentId ?? ''));
  readonly contributions = computed(() => this.data.contributionsForMember(this.memberId));
  readonly claims = computed(() => this.data.claimsForMember(this.memberId));
  readonly documents = computed(() => this.data.documents.filter(d => d.memberId === this.memberId));

  readonly confirmOpen = signal(false);
  pendingStatus: MemberStatus | null = null;

  requestStatusChange(status: MemberStatus): void {
    this.pendingStatus = status;
    this.confirmOpen.set(true);
  }

  confirmStatusChange(): void {
    const m = this.member();
    if (m && this.pendingStatus) {
      m.status = this.pendingStatus;
      this.notify.success(`${m.fullName}'s status updated to ${this.pendingStatus}.`);
    }
    this.confirmOpen.set(false);
  }
}
