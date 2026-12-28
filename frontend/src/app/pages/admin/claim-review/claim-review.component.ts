import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { AdminService, ClaimFile } from '../../../core/services/admin.service';
import { DocumentService } from '../../../core/services/document.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent, ConfirmDialogComponent } from '../../../shared/components';
import { Claim, ClaimStatus, Member } from '../../../core/models';

type ClaimView = Claim & { files: ClaimFile[] };

@Component({
  selector: 'app-claim-review',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent, ConfirmDialogComponent],
  templateUrl: './claim-review.component.html',
  styleUrl: './claim-review.component.css'
})
export class ClaimReviewComponent {
  private admin = inject(AdminService);
  private docs = inject(DocumentService);
  private route = inject(ActivatedRoute);
  private notify = inject(NotificationService);

  readonly claimId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly claim = signal<ClaimView | null>(null);
  readonly member = signal<Member | null>(null);
  readonly confirmPaid = signal(false);

  amountApproved: number | null = null;
  reviewNotes = '';

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const c = await this.admin.claim(this.claimId);
      this.claim.set(c);
      if (c) {
        this.amountApproved = c.amountApproved ?? c.amountRequested;
        this.reviewNotes = c.notes ?? '';
        this.member.set(await this.admin.member(c.memberId));
      }
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  private async decide(status: ClaimStatus, extra: { amountApproved?: number; notes?: string }, okMessage: string): Promise<boolean> {
    this.busy.set(true);
    try {
      await this.admin.decideClaim(this.claimId, { status, ...extra });
      this.claim.set(await this.admin.claim(this.claimId));
      this.notify.success(okMessage);
      return true;
    } catch (e: any) {
      this.notify.error(e.message);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  startReview(): Promise<boolean> { return this.decide('under_review', {}, 'Claim marked as under review.'); }

  approve(): Promise<boolean> {
    return this.decide('approved', { amountApproved: Number(this.amountApproved) || 0, notes: this.reviewNotes }, 'Claim approved. The member has been notified.');
  }

  reject(): Promise<boolean> {
    return this.decide('rejected', { notes: this.reviewNotes }, 'Claim rejected. The member has been notified.');
  }

  async markPaid(): Promise<void> {
    this.confirmPaid.set(false);
    await this.decide('paid', {}, 'Claim marked as paid.');
  }

  async openFile(f: ClaimFile): Promise<void> {
    try { window.open(await this.docs.signedUrl(f.filePath), '_blank', 'noopener'); }
    catch (e: any) { this.notify.error(e.message); }
  }
}
