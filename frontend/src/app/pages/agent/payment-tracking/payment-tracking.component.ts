import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentService } from '../../../core/services/agent.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Member, Payment, PaymentMethod } from '../../../core/models';

@Component({
  selector: 'app-payment-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './payment-tracking.component.html',
  styleUrl: './payment-tracking.component.css'
})
export class PaymentTrackingComponent {
  private svc = inject(AgentService);
  private notify = inject(NotificationService);

  readonly search = signal('');
  readonly showForm = signal(false);
  readonly loading = signal(true);
  readonly saving = signal(false);

  readonly myMembers = signal<Member[]>([]);
  readonly allPayments = signal<Payment[]>([]);

  readonly payments = computed(() => {
    const term = this.search().toLowerCase().trim();
    return this.allPayments().filter(p =>
      !term || p.memberName.toLowerCase().includes(term) || (p.mpesaCode ?? '').toLowerCase().includes(term));
  });

  readonly totalCollected = computed(() => this.allPayments().filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0));
  readonly pendingCount = computed(() => this.allPayments().filter(p => p.status === 'pending').length);

  form = { memberId: '', amount: null as number | null, method: 'mpesa' as PaymentMethod, reference: '' };

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [members, payments] = await Promise.all([this.svc.members(), this.svc.payments()]);
      this.myMembers.set(members);
      this.allPayments.set(payments);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  async recordPayment(): Promise<void> {
    if (!this.form.memberId || !this.form.amount || this.form.amount <= 0) {
      this.notify.error('Select a member and enter an amount.');
      return;
    }
    if (this.form.method === 'mpesa' && !/^[A-Za-z0-9]{10}$/.test(this.form.reference.trim())) {
      this.notify.error('Enter the 10-character M-Pesa code.');
      return;
    }
    this.saving.set(true);
    try {
      await this.svc.recordPayment({
        memberId: this.form.memberId, amount: this.form.amount, method: this.form.method, reference: this.form.reference,
      });
      this.notify.success('Payment recorded and sent for confirmation.');
      this.form = { memberId: '', amount: null, method: 'mpesa', reference: '' };
      this.showForm.set(false);
      this.allPayments.set(await this.svc.payments());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }
}
