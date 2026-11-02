import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';
import { GradeRate, PlanType } from '../../../core/models';

@Component({
  selector: 'app-plan-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent],
  templateUrl: './plan-form.component.html',
  styleUrl: './plan-form.component.css'
})
export class PlanFormComponent {
  private data = inject(MockDataService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notify = inject(NotificationService);

  readonly planId = this.route.snapshot.paramMap.get('id');
  readonly isEdit = !!this.planId;
  readonly existing = this.isEdit ? this.data.getPlanById(this.planId!) : undefined;

  name = this.existing?.name ?? '';
  type: PlanType = this.existing?.type ?? 'afya';
  description = this.existing?.description ?? '';
  maxCompensation = this.existing?.maxCompensation ?? 0;
  isActive = this.existing?.isActive ?? true;
  gradeRates = signal<GradeRate[]>(this.existing ? JSON.parse(JSON.stringify(this.existing.gradeRates)) : [{ grade: 'G1', label: 'Grade 1', monthlyAmount: 0 }]);

  addGrade(): void {
    this.gradeRates.update(list => [...list, { grade: 'G' + (list.length + 1), label: '', monthlyAmount: 0 }]);
  }

  removeGrade(index: number): void {
    this.gradeRates.update(list => list.filter((_, i) => i !== index));
  }

  save(): void {
    if (!this.name || !this.description) {
      this.notify.error('Plan name and description are required.');
      return;
    }
    if (this.existing) {
      Object.assign(this.existing, { name: this.name, type: this.type, description: this.description, maxCompensation: this.maxCompensation, isActive: this.isActive, gradeRates: this.gradeRates() });
      this.notify.success('Plan updated.');
    } else {
      this.data.plans.push({
        id: 'p' + Math.floor(Math.random() * 100000),
        name: this.name, type: this.type, description: this.description,
        maxCompensation: this.maxCompensation, isActive: this.isActive, gradeRates: this.gradeRates()
      });
      this.notify.success('Plan created.');
    }
    this.router.navigate(['/admin/plans']);
  }
}
