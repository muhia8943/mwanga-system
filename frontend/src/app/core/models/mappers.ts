import {
  AdminAgent, AdminOverview, AuditLogEntry, PlanChangeRequest, AgentStats, AppNotification, Claim, Contribution, FamilyMember, GradeRate, Member, MemberDocument, Payment, Plan, Relationship
} from './index';

/* Database rows are snake_case; the UI models are camelCase. These mappers are the only place that knows both. */

const num = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));

export function toPlan(r: any): Plan {
  const grades: GradeRate[] = (r.plan_grades ?? [])
    .map((g: any) => ({ grade: g.grade, label: g.label, monthlyAmount: num(g.monthly_amount) }))
    .sort((a: GradeRate, b: GradeRate) => a.grade.localeCompare(b.grade));
  return {
    id: r.id, name: r.name, type: r.type, description: r.description,
    maxCompensation: num(r.max_compensation), isActive: r.is_active, gradeRates: grades,
  };
}

export function toFamilyMember(r: any): FamilyMember {
  return {
    id: r.id, memberId: r.member_id, fullName: r.full_name, relationship: r.relationship as Relationship,
    dateOfBirth: r.date_of_birth, idNumber: r.id_number ?? undefined, mobileNumber: r.mobile_number ?? undefined,
  };
}

export function toMember(r: any): Member {
  return {
    id: r.id, memberNumber: r.member_number, fullName: r.full_name, email: r.email, phone: r.phone,
    idNumber: r.id_number, dateOfBirth: r.date_of_birth ?? '', gender: r.gender ?? 'Male',
    maritalStatus: r.marital_status, villageOrTown: r.village_or_town,
    planId: r.plan_id ?? '', planName: r.plans?.name ?? '', grade: r.grade ?? '',
    status: r.status, registeredByAgentId: r.registered_by_agent_id ?? undefined,
    joinedDate: r.joined_date, balance: num(r.balance),
    familyMembers: (r.family_members ?? []).map(toFamilyMember),
  };
}

export function toContribution(r: any): Contribution {
  return {
    id: r.id, memberId: r.member_id, amount: num(r.amount), period: r.period,
    dueDate: r.due_date, paidDate: r.paid_date ?? undefined, status: r.status,
  };
}

export function toClaim(r: any): Claim {
  return {
    id: r.id, claimNumber: r.claim_number, memberId: r.member_id, memberName: r.members?.full_name ?? '',
    type: r.type, description: r.description, amountRequested: num(r.amount_requested),
    amountApproved: r.amount_approved === null ? undefined : num(r.amount_approved),
    status: r.status, submittedDate: r.submitted_date, reviewedDate: r.reviewed_date ?? undefined,
    notes: r.notes ?? undefined, documents: (r.documents ?? []).map((d: any) => d.name),
  };
}

export function toDocument(r: any): MemberDocument & { filePath: string } {
  return {
    id: r.id, memberId: r.member_id, name: r.name, type: r.type,
    uploadedDate: (r.uploaded_at as string).slice(0, 10), fileUrl: '', filePath: r.file_path,
  };
}

export function toNotification(r: any): AppNotification {
  return { id: r.id, title: r.title, message: r.message, type: r.type, isRead: r.is_read, createdAt: r.created_at };
}

export function toPayment(r: any): Payment {
  return {
    id: r.id, memberId: r.member_id, memberName: r.members?.full_name ?? '', amount: num(r.amount),
    method: r.method, mpesaCode: r.mpesa_code ?? undefined, date: r.payment_date, status: r.status,
    recordedByAgentId: r.recorded_by ?? undefined, purpose: r.purpose,
  };
}

export function toAgentStats(r: any): AgentStats {
  return {
    agentId: r.agent_id, agentCode: r.agent_code, region: r.region,
    membersTotal: num(r.members_total), membersActive: num(r.members_active), totalCollected: num(r.total_collected),
    claimsFiled: num(r.claims_filed), claimsResolved: num(r.claims_resolved),
    collectionRate: num(r.collection_rate), retentionRate: num(r.retention_rate), performanceScore: num(r.performance_score),
  };
}

export function toAuditEntry(r: any): AuditLogEntry {
  return { id: r.id, actor: r.actor_name, actorRole: r.actor_role, action: r.action, target: r.target, timestamp: r.created_at };
}

export function toAdminOverview(r: any): AdminOverview {
  return {
    membersTotal: num(r.members_total), membersActive: num(r.members_active), membersPending: num(r.members_pending),
    agentsTotal: num(r.agents_total), totalCollected: num(r.total_collected), paymentsPending: num(r.payments_pending),
    claimsOpen: num(r.claims_open), claimsPaidOut: num(r.claims_paid_out), outstandingBalance: num(r.outstanding_balance),
  };
}

export function toAdminAgent(r: any): AdminAgent {
  return {
    id: r.id, agentCode: r.agent_code, fullName: r.full_name || r.email, email: r.email, phone: r.phone,
    region: r.region, isActive: r.is_active, joinedDate: (r.created_at as string).slice(0, 10),
    assignedMemberCount: num(r.members_total), totalCollected: num(r.total_collected), performanceScore: num(r.performance_score),
    membersActive: num(r.members_active), claimsFiled: num(r.claims_filed), claimsResolved: num(r.claims_resolved),
    collectionRate: num(r.collection_rate), retentionRate: num(r.retention_rate),
  };
}

export function toPlanChangeRequest(r: any): PlanChangeRequest {
  return {
    id: r.id, memberId: r.member_id, requestedPlanId: r.requested_plan_id,
    requestedPlanName: r.plans?.name ?? '', requestedGrade: r.requested_grade ?? '', createdAt: r.created_at,
  };
}
