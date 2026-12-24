import { Injectable, inject } from '@angular/core';
import { Plan } from '../models';
import { toPlan } from '../models/mappers';
import { MemberService } from './member.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

@Injectable({ providedIn: 'root' })
export class PlanService {
  private sb = inject(SupabaseService).client;
  private members = inject(MemberService);

  async list(): Promise<Plan[]> {
    const res = await this.sb.from('plans').select('*, plan_grades(*)').eq('is_active', true).order('name');
    return (unwrap(res) ?? []).map(toPlan);
  }

  /** Plan ids the member already has a pending change request for. */
  async pendingRequestPlanIds(): Promise<string[]> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('plan_change_requests').select('requested_plan_id').eq('member_id', memberId).eq('status', 'pending');
    return (unwrap(res) ?? []).map((r: any) => r.requested_plan_id);
  }

  async requestChange(planId: string, grade: string): Promise<void> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('plan_change_requests').insert({
      member_id: memberId, requested_plan_id: planId, requested_grade: grade,
    });
    unwrap(res);
  }
}
