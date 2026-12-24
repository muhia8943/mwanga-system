import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MemberService } from '../../../core/services/member.service';
import { PlanService } from '../../../core/services/plan.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Plan } from '../../../core/models';

@Component({
  selector: 'app-plan-selection',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, LoadingSpinnerComponent],
  templateUrl: './plan-selection.component.html',
  styleUrl: './plan-selection.component.css'
})
export class PlanSelectionComponent {
  private members = inject(MemberService);
  private planSvc = inject(PlanService);
  private notify = inject(NotificationService);

  readonly member = this.members.member;
  readonly plans = signal<Plan[]>([]);
  readonly pendingPlanIds = signal<string[]>([]);
  readonly loading = signal(true);
  readonly sending = signal<string | null>(null);

  /** Grade picked per plan id (defaults to the first grade). */
  gradeChoice: Record<string, string> = {};

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      await this.members.load();
      const [plans, pending] = await Promise.all([this.planSvc.list(), this.planSvc.pendingRequestPlanIds()]);
      this.plans.set(plans);
      this.pendingPlanIds.set(pending);
      const m = this.member();
      for (const p of plans) {
        this.gradeChoice[p.id] = m?.planId === p.id && m.grade ? m.grade : p.gradeRates[0]?.grade ?? '';
      }
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  isCurrentPlan(planId: string): boolean {
    return this.member()?.planId === planId;
  }

  isPending(planId: string): boolean {
    return this.pendingPlanIds().includes(planId);
  }

  buttonLabel(planId: string): string {
    if (this.isCurrentPlan(planId)) return 'Current Plan';
    if (this.isPending(planId)) return 'Request Sent';
    return this.member()?.planId ? 'Request Switch' : 'Choose This Plan';
  }

  async selectPlan(plan: Plan): Promise<void> {
    this.sending.set(plan.id);
    try {
      await this.planSvc.requestChange(plan.id, this.gradeChoice[plan.id]);
      this.pendingPlanIds.update(ids => [...ids, plan.id]);
      this.notify.success(`Your request for ${plan.name} has been sent to our team for approval.`);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.sending.set(null);
    }
  }
}
