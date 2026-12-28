import { Agent } from './agent.model';
import { Plan } from './plan.model';

/** Headline numbers for the admin dashboard and reports (from the admin_overview view). */
export interface AdminOverview {
  membersTotal: number;
  membersActive: number;
  membersPending: number;
  agentsTotal: number;
  totalCollected: number;
  paymentsPending: number;
  claimsOpen: number;
  claimsPaidOut: number;
  outstandingBalance: number;
}

/** An agent as the admin sees them: profile + live performance figures. */
export interface AdminAgent extends Agent {
  membersActive: number;
  claimsFiled: number;
  claimsResolved: number;
  collectionRate: number;
  retentionRate: number;
}

export interface PlanChangeRequest {
  id: string;
  memberId: string;
  requestedPlanId: string;
  requestedPlanName: string;
  requestedGrade: string;
  createdAt: string;
}

export interface Page<T> { items: T[]; total: number; }

export interface SystemSettings {
  organization_name: string;
  support_email: string;
  support_phone: string;
  registration_fee: number;
  payment_reminder_days: number;
  auto_suspend_overdue_days: number;
  maintenance_mode: boolean;
}

export type BillingTask = 'contributions' | 'overdue' | 'reminders' | 'suspend';
export type { Plan };
