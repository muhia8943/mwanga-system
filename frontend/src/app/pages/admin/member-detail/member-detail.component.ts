import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { DocumentService } from '../../../core/services/document.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { AdminAgent, Claim, Contribution, Member, MemberDocument, MemberStatus, Plan, PlanChangeRequest } from '../../../core/models';

@Component({
  selector: 'app-admin-member-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, ConfirmDialogComponent, LoadingSpinnerComponent],
  templateUrl: './member-detail.component.html',
  styleUrl: './member-detail.component.css'
})
export class AdminMemberDetailComponent {
  private admin = inject(AdminService);
  private docs = inject(DocumentService);
  private route = inject(ActivatedRoute);
  private notify = inject(NotificationService);

  readonly memberId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly loading = signal(true);
  readonly member = signal<Member | null>(null);
  readonly contributions = signal<Contribution[]>([]);
  readonly claims = signal<Claim[]>([]);
  readonly documents = signal<(MemberDocument & { filePath: string })[]>([]);
  readonly requests = signal<PlanChangeRequest[]>([]);
  readonly plans = signal<Plan[]>([]);
  readonly agents = signal<AdminAgent[]>([]);
  readonly busy = signal(false);

  // plan / agent editing
  editPlanId = '';
  editGrade = '';
  editAgentId = '';
  private originalAgentId = '';

  readonly agent = computed(() => this.agents().find(a => a.id === this.originalAgentIdSig()) ?? null);
  private originalAgentIdSig = signal('');
  readonly gradesForEdit = computed(() => this.plans().find(p => p.id === this.editPlanId)?.gradeRates ?? []);

  readonly confirmOpen = signal(false);
  pendingStatus: MemberStatus | null = null;

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      const [m, c, cl, d, r, pl, ag, agentId] = await Promise.all([
        this.admin.member(this.memberId), this.admin.memberContributions(this.memberId), this.admin.memberClaims(this.memberId),
        this.admin.memberDocuments(this.memberId), this.admin.memberPlanRequests(this.memberId),
        this.admin.plans(), this.admin.agents(), this.admin.assignedAgentId(this.memberId).catch(() => null),
      ]);
      this.member.set(m); this.contributions.set(c); this.claims.set(cl); this.documents.set(d);
      this.requests.set(r); this.plans.set(pl); this.agents.set(ag);
      this.editPlanId = m?.planId ?? ''; this.editGrade = m?.grade ?? '';
      this.originalAgentId = agentId ?? ''; this.editAgentId = this.originalAgentId; this.originalAgentIdSig.set(this.originalAgentId);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  private async refreshMember(): Promise<void> {
    this.member.set(await this.admin.member(this.memberId));
  }

  requestStatusChange(status: MemberStatus): void {
    this.pendingStatus = status;
    this.confirmOpen.set(true);
  }

  async confirmStatusChange(): Promise<void> {
    this.confirmOpen.set(false);
    const m = this.member();
    if (!m || !this.pendingStatus) return;
    this.busy.set(true);
    try {
      await this.admin.setMemberStatus(m.id, this.pendingStatus);
      await this.refreshMember();
      this.notify.success(`${m.fullName}'s status updated to ${this.pendingStatus}.`);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.busy.set(false);
    }
  }

  onPlanChange(): void { this.editGrade = ''; }

  async savePlan(): Promise<void> {
    const m = this.member();
    if (!m || !this.editPlanId || !this.editGrade) { this.notify.error('Choose a plan and a grade.'); return; }
    this.busy.set(true);
    try {
      await this.admin.setMemberPlan(m.id, this.editPlanId, this.editGrade);
      await this.refreshMember();
      this.notify.success('Plan updated. New rates apply from the next billing run.');
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.busy.set(false);
    }
  }

  async saveAgent(): Promise<void> {
    const m = this.member();
    if (!m) return;
    this.busy.set(true);
    try {
      await this.admin.assignAgent(m.id, this.editAgentId || null);
      this.originalAgentId = this.editAgentId; this.originalAgentIdSig.set(this.editAgentId);
      this.notify.success(this.editAgentId ? 'Agent assigned.' : 'Agent removed.');
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.busy.set(false);
    }
  }

  async resolveRequest(r: PlanChangeRequest, approve: boolean): Promise<void> {
    this.busy.set(true);
    try {
      await this.admin.resolvePlanRequest(r.id, approve);
      this.requests.set(await this.admin.memberPlanRequests(this.memberId));
      await this.refreshMember();
      const m = this.member();
      if (m) { this.editPlanId = m.planId; this.editGrade = m.grade; }
      this.notify.success(approve ? 'Plan change approved and applied.' : 'Request declined.');
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.busy.set(false);
    }
  }

  async openDocument(path: string): Promise<void> {
    try { window.open(await this.docs.signedUrl(path), '_blank', 'noopener'); }
    catch (e: any) { this.notify.error(e.message); }
  }
}
