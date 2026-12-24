import { Injectable, inject } from '@angular/core';
import { Contribution } from '../models';
import { toContribution } from '../models/mappers';
import { MemberService } from './member.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

@Injectable({ providedIn: 'root' })
export class ContributionService {
  private sb = inject(SupabaseService).client;
  private members = inject(MemberService);

  /** Newest first. */
  async list(): Promise<Contribution[]> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('contributions').select('*').eq('member_id', memberId).order('due_date', { ascending: false });
    return (unwrap(res) ?? []).map(toContribution);
  }
}
