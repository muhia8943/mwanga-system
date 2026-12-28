import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService, PAGE_SIZE } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent, PaginationComponent } from '../../../shared/components';
import { AuditLogEntry, UserRole } from '../../../core/models';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent, PaginationComponent],
  templateUrl: './audit-log.component.html',
  styleUrl: './audit-log.component.css'
})
export class AuditLogComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);

  readonly pageSize = PAGE_SIZE;
  readonly search = signal('');
  readonly roleFilter = signal<UserRole | 'system' | 'all'>('all');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly entries = signal<AuditLogEntry[]>([]);
  readonly loading = signal(true);
  private requestId = 0;

  constructor() { this.load(); }

  setSearch(v: string): void { this.search.set(v); this.page.set(1); this.load(); }
  setRole(r: UserRole | 'system' | 'all'): void { this.roleFilter.set(r); this.page.set(1); this.load(); }
  setPage(p: number): void { this.page.set(p); this.load(); }

  private async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const res = await this.admin.auditPage({ search: this.search(), role: this.roleFilter(), page: this.page() });
      if (id !== this.requestId) return;
      this.entries.set(res.items); this.total.set(res.total);
    } catch (e: any) {
      if (id === this.requestId) this.notify.error(e.message);
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }
}
