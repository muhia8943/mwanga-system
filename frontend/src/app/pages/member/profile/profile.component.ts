import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';
import { Member } from '../../../core/models';

const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-member-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class MemberProfileComponent {
  private data = inject(MockDataService);
  private notify = inject(NotificationService);

  member: Member = structuredClone(this.data.getMemberById(CURRENT_MEMBER_ID)!);
  editing = signal(false);

  toggleEdit(): void { this.editing.update(v => !v); }

  save(): void {
    this.editing.set(false);
    this.notify.success('Profile details updated.');
  }
}
