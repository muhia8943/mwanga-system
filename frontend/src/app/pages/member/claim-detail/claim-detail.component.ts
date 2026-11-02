import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components';

@Component({
  selector: 'app-claim-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './claim-detail.component.html',
  styleUrl: './claim-detail.component.css'
})
export class ClaimDetailComponent {
  private data = inject(MockDataService);
  private route = inject(ActivatedRoute);

  readonly claim = computed(() => this.data.getClaimById(this.route.snapshot.paramMap.get('id') ?? ''));

  readonly timeline = computed(() => {
    const c = this.claim();
    if (!c) return [];
    const steps = [
      { label: 'Submitted', date: c.submittedDate, done: true },
      { label: 'Under Review', date: c.status !== 'submitted' ? c.reviewedDate ?? c.submittedDate : '', done: c.status !== 'submitted' },
      { label: 'Decision', date: c.reviewedDate ?? '', done: ['approved', 'rejected', 'paid'].includes(c.status) },
      { label: 'Paid', date: c.status === 'paid' ? c.reviewedDate ?? '' : '', done: c.status === 'paid' },
    ];
    return steps;
  });
}
