import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, EmptyStateComponent, ConfirmDialogComponent } from '../../../shared/components';
import { FamilyMember } from '../../../core/models';

const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-family-members',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, EmptyStateComponent, ConfirmDialogComponent],
  templateUrl: './family-members.component.html',
  styleUrl: './family-members.component.css'
})
export class FamilyMembersComponent {
  private data = inject(MockDataService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly member = computed(() => this.data.getMemberById(CURRENT_MEMBER_ID));
  readonly familyMembers = signal<FamilyMember[]>(this.member()?.familyMembers ?? []);

  confirmOpen = signal(false);
  private pendingDeleteId: string | null = null;

  addMember(): void {
    this.router.navigate(['/member/family/new']);
  }

  editMember(id: string): void {
    this.router.navigate(['/member/family', id]);
  }

  askDelete(id: string): void {
    this.pendingDeleteId = id;
    this.confirmOpen.set(true);
  }

  confirmDelete(): void {
    this.familyMembers.update(list => list.filter(f => f.id !== this.pendingDeleteId));
    this.confirmOpen.set(false);
    this.notify.success('Family member removed.');
  }
}
