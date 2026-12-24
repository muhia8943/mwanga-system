import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FamilyService } from '../../../core/services/family.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, EmptyStateComponent, ConfirmDialogComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { FamilyMember } from '../../../core/models';

@Component({
  selector: 'app-family-members',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, EmptyStateComponent, ConfirmDialogComponent, LoadingSpinnerComponent],
  templateUrl: './family-members.component.html',
  styleUrl: './family-members.component.css'
})
export class FamilyMembersComponent {
  private family = inject(FamilyService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly familyMembers = signal<FamilyMember[]>([]);
  readonly loading = signal(true);
  confirmOpen = signal(false);
  private pendingDeleteId: string | null = null;

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.familyMembers.set(await this.family.list());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  addMember(): void {
    this.router.navigate(['/member/family/new']);
  }

  editMember(id: string): void {
    this.router.navigate(['/member/family', id, 'edit']);
  }

  askDelete(id: string): void {
    this.pendingDeleteId = id;
    this.confirmOpen.set(true);
  }

  async confirmDelete(): Promise<void> {
    const id = this.pendingDeleteId;
    this.confirmOpen.set(false);
    if (!id) return;
    try {
      await this.family.remove(id);
      this.familyMembers.update(list => list.filter(f => f.id !== id));
      this.notify.success('Family member removed.');
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
