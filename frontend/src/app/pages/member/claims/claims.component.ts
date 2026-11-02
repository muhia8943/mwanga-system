import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../shared/components';

const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-claims',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './claims.component.html',
  styleUrl: './claims.component.css'
})
export class ClaimsComponent {
  private data = inject(MockDataService);
  private router = inject(Router);

  readonly claims = computed(() => this.data.claimsForMember(CURRENT_MEMBER_ID));

  openClaim(id: string): void {
    this.router.navigate(['/member/claims', id]);
  }
}
