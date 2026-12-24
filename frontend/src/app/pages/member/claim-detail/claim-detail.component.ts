import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ClaimService } from '../../../core/services/claim.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Claim } from '../../../core/models';

@Component({
  selector: 'app-claim-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './claim-detail.component.html',
  styleUrl: './claim-detail.component.css'
})
export class ClaimDetailComponent {
  private svc = inject(ClaimService);
  private route = inject(ActivatedRoute);
  private notify = inject(NotificationService);

  readonly claim = signal<Claim | null>(null);
  readonly loading = signal(true);

  readonly timeline = computed(() => {
    const c = this.claim();
    if (!c) return [];
    return [
      { label: 'Submitted', date: c.submittedDate, done: true },
      { label: 'Under Review', date: c.status !== 'submitted' ? c.reviewedDate ?? c.submittedDate : '', done: c.status !== 'submitted' },
      { label: 'Decision', date: c.reviewedDate ?? '', done: ['approved', 'rejected', 'paid'].includes(c.status) },
      { label: 'Paid', date: c.status === 'paid' ? c.reviewedDate ?? '' : '', done: c.status === 'paid' },
    ];
  });

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.claim.set(await this.svc.get(this.route.snapshot.paramMap.get('id') ?? ''));
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
