import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ClaimService } from '../../../core/services/claim.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Claim } from '../../../core/models';

@Component({
  selector: 'app-claims',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './claims.component.html',
  styleUrl: './claims.component.css'
})
export class ClaimsComponent {
  private svc = inject(ClaimService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly claims = signal<Claim[]>([]);
  readonly loading = signal(true);

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.claims.set(await this.svc.list());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  openClaim(id: string): void {
    this.router.navigate(['/member/claims', id]);
  }
}
