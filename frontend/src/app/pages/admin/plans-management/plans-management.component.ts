import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent } from '../../../shared/components';
import { Plan } from '../../../core/models';

@Component({
  selector: 'app-plans-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, LoadingSpinnerComponent, EmptyStateComponent],
  templateUrl: './plans-management.component.html',
  styleUrl: './plans-management.component.css'
})
export class PlansManagementComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);

  readonly plans = signal<Plan[]>([]);
  readonly loading = signal(true);

  constructor() {
    this.admin.plans().then(p => this.plans.set(p)).catch(e => this.notify.error(e.message)).finally(() => this.loading.set(false));
  }
}
