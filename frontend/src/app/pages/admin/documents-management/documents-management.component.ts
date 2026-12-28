import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminService, PAGE_SIZE } from '../../../core/services/admin.service';
import { DocumentService } from '../../../core/services/document.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent, PaginationComponent } from '../../../shared/components';
import { MemberDocument } from '../../../core/models';

type DocRow = MemberDocument & { filePath: string; memberName: string };

@Component({
  selector: 'app-documents-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, SearchBarComponent, EmptyStateComponent, LoadingSpinnerComponent, PaginationComponent],
  templateUrl: './documents-management.component.html',
  styleUrl: './documents-management.component.css'
})
export class DocumentsManagementComponent {
  private admin = inject(AdminService);
  private docs = inject(DocumentService);
  private notify = inject(NotificationService);

  readonly pageSize = PAGE_SIZE;
  readonly search = signal('');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly documents = signal<DocRow[]>([]);
  readonly loading = signal(true);
  private requestId = 0;

  constructor() { this.load(); }

  setSearch(v: string): void { this.search.set(v); this.page.set(1); this.load(); }
  setPage(p: number): void { this.page.set(p); this.load(); }

  private async load(): Promise<void> {
    const id = ++this.requestId;
    this.loading.set(true);
    try {
      const res = await this.admin.documentsPage({ search: this.search(), page: this.page() });
      if (id !== this.requestId) return;
      this.documents.set(res.items); this.total.set(res.total);
    } catch (e: any) {
      if (id === this.requestId) this.notify.error(e.message);
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  async open(d: DocRow): Promise<void> {
    try { window.open(await this.docs.signedUrl(d.filePath), '_blank', 'noopener'); }
    catch (e: any) { this.notify.error(e.message); }
  }
}
