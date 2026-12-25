import { Injectable, inject } from '@angular/core';
import { AgentStats, Claim, ClaimType, Contribution, Member, Payment, PaymentMethod } from '../models';
import { toAgentStats, toClaim, toContribution, toMember, toPayment } from '../models/mappers';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

export interface RegisterMemberInput {
  fullName: string; phone: string; idNumber: string; dateOfBirth: string; gender: string;
  planId: string; grade: string; mpesaCode: string;
  email?: string; maritalStatus?: string; villageOrTown?: string;
}

export interface FollowUpItem {
  memberId: string; memberName: string; memberNumber: string; reason: string;
  amount: number; dueDate: string; urgency: 'overdue' | 'due-soon';
}

/**
 * Everything the agent portal needs. Row Level Security in the database already limits every query to
 * the signed-in agent's own (assigned) members, so these methods never need to filter by agent themselves,
 * except where noted.
 */
@Injectable({ providedIn: 'root' })
export class AgentService {
  private sb = inject(SupabaseService).client;
  private auth = inject(AuthService);

  private async agentId(): Promise<string> {
    await this.auth.ready;
    const id = this.auth.currentUser()?.id;
    if (!id) throw new Error('You are not signed in.');
    return id;
  }

  /** Performance figures; null if this user has no agents row yet. */
  async stats(): Promise<AgentStats | null> {
    const row = unwrap(await this.sb.from('agent_stats').select('*').maybeSingle());
    return row ? toAgentStats(row) : null;
  }

  /** Members assigned to this agent, newest first. */
  async members(): Promise<Member[]> {
    const id = await this.agentId();
    const res = await this.sb.from('members').select('*, plans(name)')
      .eq('assigned_agent_id', id).order('created_at', { ascending: false });
    return (unwrap(res) ?? []).map(toMember);
  }

  async member(memberId: string): Promise<Member | null> {
    const id = await this.agentId();
    const res = await this.sb.from('members').select('*, plans(name), family_members(*)')
      .eq('id', memberId).eq('assigned_agent_id', id).maybeSingle();
    const row = unwrap(res);
    return row ? toMember(row) : null;
  }

  async contributionsFor(memberId: string): Promise<Contribution[]> {
    const res = await this.sb.from('contributions').select('*').eq('member_id', memberId).order('due_date', { ascending: false });
    return (unwrap(res) ?? []).map(toContribution);
  }

  async claimsFor(memberId: string): Promise<Claim[]> {
    const res = await this.sb.from('claims').select('*, documents(name), members(full_name)')
      .eq('member_id', memberId).order('created_at', { ascending: false });
    return (unwrap(res) ?? []).map(toClaim);
  }

  /** Registers a member and their Ksh 200 registration-fee payment in one atomic database call. */
  async registerMember(i: RegisterMemberInput): Promise<string> {
    const res = await this.sb.rpc('agent_register_member', {
      p_full_name: i.fullName, p_phone: i.phone, p_id_number: i.idNumber, p_date_of_birth: i.dateOfBirth,
      p_gender: i.gender, p_plan_id: i.planId, p_grade: i.grade, p_mpesa_code: i.mpesaCode,
      p_email: i.email ?? '', p_marital_status: i.maritalStatus ?? 'Single', p_village_or_town: i.villageOrTown ?? '',
    });
    return unwrap(res) as string;
  }

  /** Payments for this agent's members, newest first. */
  async payments(): Promise<Payment[]> {
    const res = await this.sb.from('payments').select('*, members(full_name)')
      .order('payment_date', { ascending: false }).order('created_at', { ascending: false });
    return (unwrap(res) ?? []).map(toPayment);
  }

  /** Records a PENDING payment; staff confirm it later. */
  async recordPayment(i: { memberId: string; amount: number; method: PaymentMethod; reference?: string }): Promise<void> {
    const agent = await this.agentId();
    const res = await this.sb.from('payments').insert({
      member_id: i.memberId, amount: i.amount, method: i.method,
      mpesa_code: i.reference?.trim() ? i.reference.trim().toUpperCase() : null,
      status: 'pending', purpose: 'contribution', recorded_by: agent,
    });
    unwrap(res);
  }

  /** Claims for this agent's members, newest first. */
  async claims(): Promise<Claim[]> {
    const res = await this.sb.from('claims').select('*, documents(name), members(full_name)').order('created_at', { ascending: false });
    return (unwrap(res) ?? []).map(toClaim);
  }

  async submitClaim(i: { memberId: string; type: ClaimType; description: string; amountRequested: number }): Promise<string> {
    const agent = await this.agentId();
    const res = await this.sb.from('claims').insert({
      member_id: i.memberId, type: i.type, description: i.description.trim(),
      amount_requested: i.amountRequested, submitted_by: agent,
    }).select('claim_number').single();
    return unwrap(res).claim_number as string;
  }

  /** Members who need a nudge: overdue contributions, outstanding balances, registrations awaiting approval. */
  async followUps(): Promise<FollowUpItem[]> {
    const members = await this.members();
    const res = await this.sb.from('contributions').select('*, members(full_name, member_number)')
      .eq('status', 'overdue').order('due_date');
    const overdue = unwrap(res) ?? [];

    const items: FollowUpItem[] = [];
    const overdueMemberIds = new Set<string>();
    for (const c of overdue) {
      overdueMemberIds.add(c.member_id);
      items.push({
        memberId: c.member_id, memberName: c.members?.full_name ?? '', memberNumber: c.members?.member_number ?? '',
        reason: `Overdue contribution — ${c.period}`, amount: Number(c.amount), dueDate: c.due_date, urgency: 'overdue',
      });
    }
    for (const m of members) {
      if (m.balance > 0 && !overdueMemberIds.has(m.id)) {
        items.push({ memberId: m.id, memberName: m.fullName, memberNumber: m.memberNumber, reason: 'Outstanding balance', amount: m.balance, dueDate: '—', urgency: 'due-soon' });
      }
      if (m.status === 'pending') {
        items.push({ memberId: m.id, memberName: m.fullName, memberNumber: m.memberNumber, reason: 'Registration pending approval', amount: 0, dueDate: '—', urgency: 'due-soon' });
      }
    }
    return items;
  }
}
