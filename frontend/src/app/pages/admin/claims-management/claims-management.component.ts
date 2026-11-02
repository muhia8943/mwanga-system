import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent } from '../../../shared/components';
import { ClaimStatus } from '../../../core/models';

@Component({
  selector: 'app-claims-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent],
  templateUrl: './claims-management.component.html',
  styleUrl: './claims-management.component.css'
})
export class ClaimsManagementComponent {
  private data = inject(MockDataService);
  router = inject(Router);

  readonly search = signal('');
  readonly statusFilter = signal<ClaimStatus | 'all'>('all');

  readonly claims = computed(() => {
    const term = this.search().toLowerCase().trim();
    const status = this.statusFilter();
    return [...this.data.claims]
      .filter(c => (status === 'all' || c.status === status) && (!term || c.memberName.toLowerCase().includes(term) || c.claimNumber.toLowerCase().includes(term)))
      .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate));
  });

  openClaim(id: string): void {
    this.router.navigate(['/admin/claims', id]);
  }
}
