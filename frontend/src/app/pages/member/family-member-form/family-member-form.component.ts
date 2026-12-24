import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FamilyService } from '../../../core/services/family.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Relationship } from '../../../core/models';

@Component({
  selector: 'app-family-member-form',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, LoadingSpinnerComponent],
  templateUrl: './family-member-form.component.html',
  styleUrl: './family-member-form.component.css'
})
export class FamilyMemberFormComponent {
  private family = inject(FamilyService);
  private notify = inject(NotificationService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  /** Route is family/new (no id) or family/:id/edit. */
  private readonly editId = this.route.snapshot.paramMap.get('id');
  readonly isEditMode = signal(!!this.editId);
  readonly loading = signal(!!this.editId);
  readonly saving = signal(false);

  fullName = '';
  relationship: Relationship = 'child';
  dateOfBirth = '';
  idNumber = '';
  mobileNumber = '';

  constructor() {
    if (this.editId) this.loadExisting(this.editId);
  }

  private async loadExisting(id: string): Promise<void> {
    try {
      const f = await this.family.get(id);
      if (!f) {
        this.notify.error('That family member could not be found.');
        this.router.navigate(['/member/family']);
        return;
      }
      this.fullName = f.fullName;
      this.relationship = f.relationship;
      this.dateOfBirth = f.dateOfBirth;
      this.idNumber = f.idNumber ?? '';
      this.mobileNumber = f.mobileNumber ?? '';
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    this.saving.set(true);
    const input = {
      fullName: this.fullName, relationship: this.relationship, dateOfBirth: this.dateOfBirth,
      idNumber: this.idNumber, mobileNumber: this.mobileNumber,
    };
    try {
      if (this.editId) await this.family.update(this.editId, input);
      else await this.family.add(input);
      this.notify.success(this.isEditMode() ? 'Family member updated.' : 'Family member added.');
      this.router.navigate(['/member/family']);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }

  cancel(): void {
    this.router.navigate(['/member/family']);
  }
}
