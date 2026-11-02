import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent } from '../../../shared/components';

const CURRENT_AGENT_ID = 'a1'; // demo stand-in for authenticated agent

@Component({
  selector: 'app-payment-tracking',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent],
  templateUrl: './payment-tracking.component.html',
  styleUrl: './payment-tracking.component.css'
})
export class PaymentTrackingComponent {
  private data = inject(MockDataService);
  private notify = inject(NotificationService);
  router = inject(Router);

  readonly search = signal('');
  readonly showForm = signal(false);

  readonly myMembers = computed(() => this.data.membersForAgent(CURRENT_AGENT_ID));
  readonly payments = computed(() => {
    const memberIds = new Set(this.myMembers().map(m => m.id));
    const term = this.search().toLowerCase().trim();
    return this.data.payments
      .filter(p => memberIds.has(p.memberId))
      .filter(p => !term || p.memberName.toLowerCase().includes(term))
      .sort((a, b) => b.date.localeCompare(a.date));
  });

  readonly totalCollected = computed(() => this.payments().filter(p => p.status === 'confirmed').reduce((s, p) => s + p.amount, 0));
  readonly pendingCount = computed(() => this.payments().filter(p => p.status === 'pending').length);

  form = { memberId: '', amount: 0, method: 'mpesa' as 'mpesa' | 'bank' | 'cash', mpesaCode: '' };

  recordPayment(): void {
    if (!this.form.memberId || !this.form.amount) {
      this.notify.error('Select a member and enter an amount.');
      return;
    }
    const member = this.data.getMemberById(this.form.memberId);
    this.data.payments.unshift({
      id: 'pay' + Math.floor(Math.random() * 100000),
      memberId: this.form.memberId,
      memberName: member?.fullName ?? '',
      amount: this.form.amount,
      method: this.form.method,
      mpesaCode: this.form.mpesaCode || undefined,
      date: new Date().toISOString().slice(0, 10),
      status: 'pending',
      recordedByAgentId: CURRENT_AGENT_ID
    });
    this.notify.success('Payment recorded and sent for confirmation.');
    this.form = { memberId: '', amount: 0, method: 'mpesa', mpesaCode: '' };
    this.showForm.set(false);
  }
}
