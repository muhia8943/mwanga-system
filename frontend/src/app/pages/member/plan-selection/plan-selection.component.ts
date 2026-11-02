import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';

const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-plan-selection',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent],
  templateUrl: './plan-selection.component.html',
  styleUrl: './plan-selection.component.css'
})
export class PlanSelectionComponent {
  private data = inject(MockDataService);
  private notify = inject(NotificationService);

  readonly plans = this.data.plans;
  readonly member = computed(() => this.data.getMemberById(CURRENT_MEMBER_ID));

  isCurrentPlan(planId: string): boolean {
    return this.member()?.planId === planId;
  }

  selectPlan(planName: string): void {
    this.notify.info(`A request to switch to ${planName} has been sent to our team for approval.`);
  }
}
