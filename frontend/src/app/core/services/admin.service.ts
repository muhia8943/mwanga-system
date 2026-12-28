import { Injectable, inject } from '@angular/core';
import {
  AdminAgent, AdminOverview, AuditLogEntry, BillingTask, Claim, ClaimStatus, Contribution, Member, MemberDocument,
  MemberStatus, Page, Payment, Plan, PlanChangeRequest, PlanType, UserRole
} from '../models';
import {
  toAdminAgent, toAdminOverview, toAuditEntry, toClaim, toContribution, toDocument, toMember, toPayment, toPlan, toPlanChangeRequest
} from '../models/mappers';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

export const PAGE_SIZE = 20;

/** Removes characters that have a special meaning inside a PostgREST filter string. */
function clean(term: string): string {
  return term.replace(/[,()%*\\"']/g, ' ').trim();
}

function range(page: number): [number, number] {
  return [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1];
}

export interface ClaimFile { id: string; name: string; filePath: string; }

/**
 * Everything the admin portal reads or writes. The database (Row Level Security + triggers in 06_admin.sql)
 * is what actually enforces "admins only" and the business rules; these methods just ask.
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private sb = inject(SupabaseService).client;

  // ---------------- dashboard / reports ----------------
  async overview(): Promise<AdminOverview> {
    return toAdminOverview(unwrap(await this.sb.from('admin_overview').select('*').single()));
  }

  async recentClaims(n = 5): Promise<Claim[]> {
    const res = await this.sb.from('claims').select('*, documents(name), members(full_name)').order('created_at', { ascending: false }).limit(n);
    return (unwrap(res) ?? []).map(toClaim);
  }

  async recentActivity(n = 6): Promise<AuditLogEntry[]> {
    const res = await this.sb.from('audit_log').select('*').order('created_at', { ascending: false }).limit(n);
    return (unwrap(res) ?? []).map(toAuditEntry);
  }

  async membersByPlan(): Promise<{ name: string; members: number }[]> {
    const res = await this.sb.from('admin_members_by_plan').select('name, members').order('members', { ascending: false });
    return unwrap(res) ?? [];
  }

  async membersByTown(): Promise<{ town: string; members: number }[]> {
    const res = await this.sb.from('admin_members_by_town').select('town, members').order('members', { ascending: false }).limit(12);
    return unwrap(res) ?? [];
  }

  /** Every member (all pages) for the CSV export. */
  async allMembersForExport(): Promise<Member[]> {
    const out: Member[] = [];
    for (let from = 0; ; from += 1000) {
      const res = await this.sb.from('members').select('*, plans(name)').order('member_number').range(from, from + 999);
      const rows = unwrap(res) ?? [];
      out.push(...rows.map(toMember));
      if (rows.length < 1000) break;
    }
    return out;
  }

  // ---------------- members ----------------
  /** ids of members whose name, number, phone or ID number match the search text. */
  private async memberIdsMatching(term: string): Promise<string[]> {
    const t = clean(term);
    if (!t) return [];
    const res = await this.sb.from('members').select('id')
      .or(`full_name.ilike.%${t}%,member_number.ilike.%${t}%,phone.ilike.%${t}%,id_number.ilike.%${t}%`).limit(200);
    return (unwrap(res) ?? []).map((r: any) => r.id);
  }

  async membersPage(o: { search: string; status: MemberStatus | 'all'; page: number }): Promise<Page<Member>> {
    let q = this.sb.from('members').select('*, plans(name)', { count: 'exact' });
    const t = clean(o.search);
    if (t) q = q.or(`full_name.ilike.%${t}%,member_number.ilike.%${t}%,phone.ilike.%${t}%,id_number.ilike.%${t}%`);
    if (o.status !== 'all') q = q.eq('status', o.status);
    const [a, b] = range(o.page);
    const res = await q.order('created_at', { ascending: false }).range(a, b);
    if (res.error) throw new Error(res.error.message);
    return { items: (res.data ?? []).map(toMember), total: res.count ?? 0 };
  }

  async member(id: string): Promise<Member | null> {
    const res = await this.sb.from('members').select('*, plans(name), family_members(*)').eq('id', id).maybeSingle();
    const row = unwrap(res);
    return row ? toMember(row) : null;
  }

  async memberContributions(id: string): Promise<Contribution[]> {
    const res = await this.sb.from('contributions').select('*').eq('member_id', id).order('due_date', { ascending: false });
    return (unwrap(res) ?? []).map(toContribution);
  }

  async memberClaims(id: string): Promise<Claim[]> {
    const res = await this.sb.from('claims').select('*, documents(name), members(full_name)').eq('member_id', id).order('created_at', { ascending: false });
    return (unwrap(res) ?? []).map(toClaim);
  }

  async memberDocuments(id: string): Promise<(MemberDocument & { filePath: string })[]> {
    const res = await this.sb.from('documents').select('*').eq('member_id', id).order('uploaded_at', { ascending: false });
    return (unwrap(res) ?? []).map(toDocument);
  }

  async memberPlanRequests(id: string): Promise<PlanChangeRequest[]> {
    const res = await this.sb.from('plan_change_requests').select('*, plans:requested_plan_id(name)').eq('member_id', id).eq('status', 'pending').order('created_at');
    return (unwrap(res) ?? []).map(toPlanChangeRequest);
  }

  async setMemberStatus(id: string, status: MemberStatus): Promise<void> {
    unwrap(await this.sb.from('members').update({ status }).eq('id', id));
  }

  async setMemberPlan(id: string, planId: string, grade: string): Promise<void> {
    unwrap(await this.sb.from('members').update({ plan_id: planId, grade }).eq('id', id));
  }

  async assignAgent(memberId: string, agentId: string | null): Promise<void> {
    unwrap(await this.sb.from('members').update({ assigned_agent_id: agentId }).eq('id', memberId));
  }

  async assignedAgentId(memberId: string): Promise<string | null> {
    const res = await this.sb.from('members').select('assigned_agent_id').eq('id', memberId).single();
    return unwrap(res).assigned_agent_id ?? null;
  }

  async resolvePlanRequest(requestId: string, approve: boolean): Promise<void> {
    unwrap(await this.sb.rpc('admin_resolve_plan_request', { p_request_id: requestId, p_approve: approve }));
  }

  // ---------------- agents ----------------
  async agents(): Promise<AdminAgent[]> {
    const res = await this.sb.from('admin_agents').select('*').order('agent_code');
    return (unwrap(res) ?? []).map(toAdminAgent);
  }

  async agent(id: string): Promise<AdminAgent | null> {
    const res = await this.sb.from('admin_agents').select('*').eq('id', id).maybeSingle();
    const row = unwrap(res);
    return row ? toAdminAgent(row) : null;
  }

  async agentMembers(id: string): Promise<Member[]> {
    const res = await this.sb.from('members').select('*, plans(name)').eq('assigned_agent_id', id).order('created_at', { ascending: false }).limit(200);
    return (unwrap(res) ?? []).map(toMember);
  }

  async promoteAgent(email: string, region: string): Promise<void> {
    unwrap(await this.sb.rpc('admin_promote_agent', { p_email: email.trim(), p_region: region.trim() }));
  }

  async demoteAgent(id: string): Promise<void> {
    unwrap(await this.sb.rpc('admin_demote_agent', { p_agent_id: id }));
  }

  async setAgentActive(id: string, active: boolean): Promise<void> {
    unwrap(await this.sb.from('profiles').update({ is_active: active }).eq('id', id));
  }

  async setAgentRegion(id: string, region: string): Promise<void> {
    unwrap(await this.sb.from('agents').update({ region: region.trim() }).eq('user_id', id));
  }

  // ---------------- plans ----------------
  async plans(): Promise<Plan[]> {
    const res = await this.sb.from('plans').select('*, plan_grades(*)').order('name');
    return (unwrap(res) ?? []).map(toPlan);
  }

  async plan(id: string): Promise<Plan | null> {
    const res = await this.sb.from('plans').select('*, plan_grades(*)').eq('id', id).maybeSingle();
    const row = unwrap(res);
    return row ? toPlan(row) : null;
  }

  async savePlan(p: { id?: string; name: string; type: PlanType; description: string; maxCompensation: number; isActive: boolean;
                      grades: { grade: string; label: string; monthlyAmount: number }[] }): Promise<void> {
    unwrap(await this.sb.rpc('admin_save_plan', {
      p_id: p.id ?? null, p_name: p.name, p_type: p.type, p_description: p.description,
      p_max_compensation: p.maxCompensation, p_is_active: p.isActive, p_grades: p.grades,
    }));
  }

  // ---------------- payments ----------------
  async paymentsPage(o: { search: string; status: Payment['status'] | 'all'; page: number }): Promise<Page<Payment>> {
    let q = this.sb.from('payments').select('*, members(full_name, member_number)', { count: 'exact' });
    const t = clean(o.search);
    if (t) {
      const ids = await this.memberIdsMatching(t);
      q = q.or(ids.length ? `mpesa_code.ilike.%${t}%,member_id.in.(${ids.join(',')})` : `mpesa_code.ilike.%${t}%`);
    }
    if (o.status !== 'all') q = q.eq('status', o.status);
    const [a, b] = range(o.page);
    const res = await q.order('created_at', { ascending: false }).range(a, b);
    if (res.error) throw new Error(res.error.message);
    return { items: (res.data ?? []).map(toPayment), total: res.count ?? 0 };
  }

  /** Confirming settles the member's oldest unpaid contributions (database trigger). Only a pending payment can be decided. */
  async decidePayment(id: string, status: 'confirmed' | 'failed'): Promise<void> {
    unwrap(await this.sb.from('payments').update({ status }).eq('id', id).eq('status', 'pending'));
  }

  // ---------------- claims ----------------
  async claimsPage(o: { search: string; status: ClaimStatus | 'all'; page: number }): Promise<Page<Claim>> {
    let q = this.sb.from('claims').select('*, documents(name), members(full_name)', { count: 'exact' });
    const t = clean(o.search);
    if (t) {
      const ids = await this.memberIdsMatching(t);
      q = q.or(ids.length ? `claim_number.ilike.%${t}%,member_id.in.(${ids.join(',')})` : `claim_number.ilike.%${t}%`);
    }
    if (o.status !== 'all') q = q.eq('status', o.status);
    const [a, b] = range(o.page);
    const res = await q.order('created_at', { ascending: false }).range(a, b);
    if (res.error) throw new Error(res.error.message);
    return { items: (res.data ?? []).map(toClaim), total: res.count ?? 0 };
  }

  async claim(id: string): Promise<(Claim & { files: ClaimFile[] }) | null> {
    const res = await this.sb.from('claims').select('*, documents(id, name, file_path), members(full_name)').eq('id', id).maybeSingle();
    const row = unwrap(res);
    if (!row) return null;
    return { ...toClaim(row), files: (row.documents ?? []).map((d: any) => ({ id: d.id, name: d.name, filePath: d.file_path })) };
  }

  async decideClaim(id: string, patch: { status: ClaimStatus; amountApproved?: number; notes?: string }): Promise<void> {
    const update: Record<string, unknown> = { status: patch.status };
    if (patch.amountApproved !== undefined) update['amount_approved'] = patch.amountApproved;
    if (patch.notes !== undefined) update['notes'] = patch.notes.trim() || null;
    unwrap(await this.sb.from('claims').update(update).eq('id', id));
  }

  // ---------------- documents ----------------
  async documentsPage(o: { search: string; page: number }): Promise<Page<MemberDocument & { filePath: string; memberName: string }>> {
    let q = this.sb.from('documents').select('*, members(full_name)', { count: 'exact' });
    const t = clean(o.search);
    if (t) {
      const ids = await this.memberIdsMatching(t);
      q = q.or(ids.length ? `name.ilike.%${t}%,member_id.in.(${ids.join(',')})` : `name.ilike.%${t}%`);
    }
    const [a, b] = range(o.page);
    const res = await q.order('uploaded_at', { ascending: false }).range(a, b);
    if (res.error) throw new Error(res.error.message);
    return { items: (res.data ?? []).map((r: any) => ({ ...toDocument(r), memberName: r.members?.full_name ?? 'Unknown' })), total: res.count ?? 0 };
  }

  // ---------------- audit log ----------------
  async auditPage(o: { search: string; role: UserRole | 'system' | 'all'; page: number }): Promise<Page<AuditLogEntry>> {
    let q = this.sb.from('audit_log').select('*', { count: 'exact' });
    const t = clean(o.search);
    if (t) q = q.or(`actor_name.ilike.%${t}%,action.ilike.%${t}%,target.ilike.%${t}%`);
    if (o.role !== 'all') q = q.eq('actor_role', o.role);
    const [a, b] = range(o.page);
    const res = await q.order('created_at', { ascending: false }).range(a, b);
    if (res.error) throw new Error(res.error.message);
    return { items: (res.data ?? []).map(toAuditEntry), total: res.count ?? 0 };
  }

  // ---------------- billing ----------------
  async runBilling(task: BillingTask): Promise<number> {
    return unwrap(await this.sb.rpc('run_billing_task', { p_task: task })) as number;
  }
}
