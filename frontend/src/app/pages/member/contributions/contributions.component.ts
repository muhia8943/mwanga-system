import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ContributionService } from '../../../core/services/contribution.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Contribution } from '../../../core/models';

@Component({
  selector: 'app-contributions',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './contributions.component.html',
  styleUrl: './contributions.component.css'
})
export class ContributionsComponent {
  private svc = inject(ContributionService);
  private notify = inject(NotificationService);

  readonly contributions = signal<Contribution[]>([]);
  readonly loading = signal(true);

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.contributions.set(await this.svc.list());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }
}
