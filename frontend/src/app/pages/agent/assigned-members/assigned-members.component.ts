import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AgentService } from '../../../core/services/agent.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { Member } from '../../../core/models';

@Component({
  selector: 'app-assigned-members',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './assigned-members.component.html',
  styleUrl: './assigned-members.component.css'
})
export class AssignedMembersComponent {
  private svc = inject(AgentService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly search = signal('');
  readonly allMembers = signal<Member[]>([]);
  readonly loading = signal(true);

  readonly members = computed(() => {
    const term = this.search().toLowerCase().trim();
    if (!term) return this.allMembers();
    return this.allMembers().filter(m =>
      m.fullName.toLowerCase().includes(term) || m.memberNumber.toLowerCase().includes(term) || m.phone.includes(term)
    );
  });

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.allMembers.set(await this.svc.members());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  openMember(id: string): void {
    this.router.navigate(['/agent/assigned-members', id]);
  }
}
