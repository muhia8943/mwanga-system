import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, LoadingSpinnerComponent, EmptyStateComponent } from '../../../shared/components';
import { GradeRate, PlanType } from '../../../core/models';

@Component({
  selector: 'app-plan-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, LoadingSpinnerComponent, EmptyStateComponent],
  templateUrl: './plan-form.component.html',
  styleUrl: './plan-form.component.css'
})
export class PlanFormComponent {
  private admin = inject(AdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notify = inject(NotificationService);

  readonly planId = this.route.snapshot.paramMap.get('id');
  readonly isEdit = !!this.planId;
  readonly loading = signal(this.isEdit);
  readonly notFound = signal(false);
  readonly saving = signal(false);

  name = '';
  type: PlanType = 'afya';
  description = '';
  maxCompensation = 0;
  isActive = true;
  gradeRates = signal<GradeRate[]>([{ grade: 'G1', label: 'Grade 1', monthlyAmount: 0 }]);

  constructor() {
    if (this.planId) this.loadExisting(this.planId);
  }

  private async loadExisting(id: string): Promise<void> {
    try {
      const p = await this.admin.plan(id);
      if (!p) { this.notFound.set(true); return; }
      this.name = p.name; this.type = p.type; this.description = p.description;
      this.maxCompensation = p.maxCompensation; this.isActive = p.isActive;
      this.gradeRates.set(p.gradeRates.map(g => ({ ...g })));
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  addGrade(): void {
    this.gradeRates.update(list => [...list, { grade: 'G' + (list.length + 1), label: '', monthlyAmount: 0 }]);
  }

  removeGrade(index: number): void {
    this.gradeRates.update(list => list.filter((_, i) => i !== index));
  }

  async save(): Promise<void> {
    if (!this.name.trim() || !this.description.trim()) { this.notify.error('Plan name and description are required.'); return; }
    this.saving.set(true);
    try {
      await this.admin.savePlan({
        id: this.planId ?? undefined, name: this.name, type: this.type, description: this.description,
        maxCompensation: Number(this.maxCompensation) || 0, isActive: this.isActive,
        grades: this.gradeRates().map(g => ({ grade: g.grade.trim(), label: g.label.trim(), monthlyAmount: Number(g.monthlyAmount) })),
      });
      this.notify.success(this.isEdit ? 'Plan updated.' : 'Plan created.');
      this.router.navigate(['/admin/plans']);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }
}
