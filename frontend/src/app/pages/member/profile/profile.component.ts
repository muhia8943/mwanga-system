import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MemberService } from '../../../core/services/member.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, LoadingSpinnerComponent } from '../../../shared/components';

@Component({
  selector: 'app-member-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, LoadingSpinnerComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class MemberProfileComponent {
  private members = inject(MemberService);
  private notify = inject(NotificationService);

  readonly member = this.members.member;
  readonly loading = signal(true);
  readonly editing = signal(false);
  readonly saving = signal(false);

  draft = { fullName: '', phone: '', maritalStatus: 'Single', villageOrTown: '' };

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      await this.members.load();
      this.resetDraft();
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  private resetDraft(): void {
    const m = this.member();
    if (m) this.draft = { fullName: m.fullName, phone: m.phone, maritalStatus: m.maritalStatus, villageOrTown: m.villageOrTown };
  }

  startEdit(): void { this.editing.set(true); }

  cancelEdit(): void {
    this.resetDraft();
    this.editing.set(false);
  }

  async save(): Promise<void> {
    if (!this.draft.fullName.trim() || !this.draft.phone.trim()) {
      this.notify.error('Name and phone number are required.');
      return;
    }
    this.saving.set(true);
    try {
      await this.members.updateProfile(this.draft);
      this.editing.set(false);
      this.notify.success('Profile details updated.');
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }
}
