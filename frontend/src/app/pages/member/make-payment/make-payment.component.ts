import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MemberService } from '../../../core/services/member.service';
import { PaymentService } from '../../../core/services/payment.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';

@Component({
  selector: 'app-make-payment',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './make-payment.component.html',
  styleUrl: './make-payment.component.css'
})
export class MakePaymentComponent {
  private members = inject(MemberService);
  private payments = inject(PaymentService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly member = this.members.member;
  amount: number | null = null;
  mpesaCode = '';
  submitting = signal(false);

  constructor() {
    // Pre-fill with what the member currently owes, if anything.
    this.members.load().then(m => { if (m && m.balance > 0 && this.amount === null) this.amount = m.balance; }).catch(() => {});
  }

  async submit(): Promise<void> {
    if (!this.amount || this.amount <= 0) return;
    this.submitting.set(true);
    try {
      await this.payments.submitMpesa(this.amount, this.mpesaCode);
      this.notify.success('Payment submitted. We will confirm it against the M-Pesa statement shortly.');
      this.router.navigate(['/member/contributions']);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.submitting.set(false);
    }
  }
}
