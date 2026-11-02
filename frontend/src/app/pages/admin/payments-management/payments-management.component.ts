import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, StatCardComponent } from '../../../shared/components';

@Component({
  selector: 'app-payments-management',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, StatCardComponent],
  templateUrl: './payments-management.component.html',
  styleUrl: './payments-management.component.css'
})
export class PaymentsManagementComponent {
  data = inject(MockDataService);
  private notify = inject(NotificationService);

  readonly search = signal('');
  readonly payments = computed(() => {
    const term = this.search().toLowerCase().trim();
    return [...this.data.payments]
      .filter(p => !term || p.memberName.toLowerCase().includes(term) || (p.mpesaCode ?? '').toLowerCase().includes(term))
      .sort((a, b) => b.date.localeCompare(a.date));
  });

  readonly totalConfirmed = computed(() => this.data.payments.filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0));
  readonly pendingCount = computed(() => this.data.payments.filter(p => p.status === 'pending').length);

  confirm(id: string): void {
    const p = this.data.payments.find(x => x.id === id);
    if (p) { p.status = 'confirmed'; this.notify.success(`Payment from ${p.memberName} confirmed.`); }
  }

  reject(id: string): void {
    const p = this.data.payments.find(x => x.id === id);
    if (p) { p.status = 'failed'; this.notify.info(`Payment from ${p.memberName} marked failed.`); }
  }
}
