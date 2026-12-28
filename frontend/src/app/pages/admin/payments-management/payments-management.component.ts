import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService, PAGE_SIZE } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, StatCardComponent, LoadingSpinnerComponent, PaginationComponent, ConfirmDialogComponent } from '../../../shared/components';
import { AdminOverview, Payment } from '../../../core/models';

@Component({
  selector: 'app-payments-management',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, StatCardComponent, LoadingSpinnerComponent, PaginationComponent, ConfirmDialogComponent],
  templateUrl: './payments-management.component.html',
  styleUrl: './payments-management.component.css'
})
export class PaymentsManagementComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);

  readonly pageSize = PAGE_SIZE;
  readonly search = signal('');
  readonly statusFilter = signal<Payment['status'] | 'all'>('pending');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly payments = signal<Payment[]>([]);
  readonly overview = signal<AdminOverview | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly pendingAction = signal<{ payment: Payment; status: 'confirmed' | 'failed' } | null>(null);
  private requestId = 0;

  constructor() { this.load(); }

  setSearch(v: string): void { this.search.set(v); this.page.set(1); this.load(); }
  setStatus(s: Payment['status'] | 'all'): void { this.statusFilter.set(s); this.page.set(1); this.load(); }
  setPage(p: number): void { this.page.set(p); this.load(); }

  private async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const [res, ov] = await Promise.all([
        this.admin.paymentsPage({ search: this.search(), status: this.statusFilter(), page: this.page() }),
        this.admin.overview(),
      ]);
      if (id !== this.requestId) return;
      this.payments.set(res.items); this.total.set(res.total); this.overview.set(ov);
    } catch (e: any) {
      if (id === this.requestId) this.notify.error(e.message);
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  ask(payment: Payment, status: 'confirmed' | 'failed'): void { this.pendingAction.set({ payment, status }); }

  async decide(): Promise<void> {
    const a = this.pendingAction();
    this.pendingAction.set(null);
    if (!a) return;
    this.busy.set(true);
    try {
      await this.admin.decidePayment(a.payment.id, a.status);
      this.notify.success(a.status === 'confirmed' ? `Payment from ${a.payment.memberName} confirmed.` : `Payment from ${a.payment.memberName} marked failed.`);
      await this.load();
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.busy.set(false);
    }
  }
}
