import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth.service';
import { MemberService } from './member.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private sb = inject(SupabaseService).client;
  private members = inject(MemberService);
  private auth = inject(AuthService);

  /**
   * Records the member's M-Pesa payment as PENDING. Staff confirm it against the M-Pesa statement;
   * confirming it settles the oldest unpaid contributions automatically (database trigger).
   */
  async submitMpesa(amount: number, mpesaCode: string): Promise<void> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('payments').insert({
      member_id: memberId,
      amount,
      method: 'mpesa',
      mpesa_code: mpesaCode.trim().toUpperCase(),
      status: 'pending',
      recorded_by: this.auth.currentUser()!.id,
    });
    unwrap(res);
  }
}
