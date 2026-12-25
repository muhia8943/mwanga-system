import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../../../../frontend/src/app/shared/components';

@Component({
  selector: 'app-claim-review',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './claim-review.component.html',
  styleUrl: './claim-review.component.css'
})
export class ClaimReviewComponent {
  private data = inject(MockDataService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notify = inject(NotificationService);

  readonly claimId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly claim = computed(() => this.data.getClaimById(this.claimId));
  readonly member = computed(() => this.data.getMemberById(this.claim()?.memberId ?? ''));

  amountApproved = signal(this.claim()?.amountApproved ?? this.claim()?.amountRequested ?? 0);
  reviewNotes = signal(this.claim()?.notes ?? '');

  approve(): void {
    const c = this.claim();
    if (!c) return;
    c.status = 'approved';
    c.amountApproved = this.amountApproved();
    c.notes = this.reviewNotes();
    c.reviewedDate = new Date().toISOString().slice(0, 10);
    this.notify.success(`Claim ${c.claimNumber} approved.`);
    this.router.navigate(['/admin/claims']);
  }

  reject(): void {
    const c = this.claim();
    if (!c) return;
    c.status = 'rejected';
    c.notes = this.reviewNotes();
    c.reviewedDate = new Date().toISOString().slice(0, 10);
    this.notify.info(`Claim ${c.claimNumber} rejected.`);
    this.router.navigate(['/admin/claims']);
  }

  markPaid(): void {
    const c = this.claim();
    if (!c) return;
    c.status = 'paid';
    this.notify.success(`Claim ${c.claimNumber} marked as paid.`);
  }
}
