import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AdminService, PAGE_SIZE } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent, PaginationComponent } from '../../../shared/components';
import { Member, MemberStatus } from '../../../core/models';

@Component({
  selector: 'app-members-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent, PaginationComponent],
  templateUrl: './members-management.component.html',
  styleUrl: './members-management.component.css'
})
export class MembersManagementComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);
  router = inject(Router);

  readonly pageSize = PAGE_SIZE;
  readonly search = signal('');
  readonly statusFilter = signal<MemberStatus | 'all'>('all');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly members = signal<Member[]>([]);
  readonly loading = signal(true);
  private requestId = 0;

  constructor() { this.load(); }

  setSearch(v: string): void { this.search.set(v); this.page.set(1); this.load(); }
  setStatus(s: MemberStatus | 'all'): void { this.statusFilter.set(s); this.page.set(1); this.load(); }
  setPage(p: number): void { this.page.set(p); this.load(); }

  private async load(): Promise<void> {
    const id = ++this.requestId; // ignore answers that arrive after a newer request
    this.loading.set(true);
    try {
      const res = await this.admin.membersPage({ search: this.search(), status: this.statusFilter(), page: this.page() });
      if (id !== this.requestId) return;
      this.members.set(res.items); this.total.set(res.total);
    } catch (e: any) {
      if (id === this.requestId) this.notify.error(e.message);
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  openMember(id: string): void { this.router.navigate(['/admin/members', id]); }
}
