import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, SearchBarComponent, EmptyStateComponent, StatusBadgeComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { AdminAgent } from '../../../core/models';

@Component({
  selector: 'app-agents-management',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, PageHeaderComponent, SearchBarComponent, EmptyStateComponent, StatusBadgeComponent, LoadingSpinnerComponent],
  templateUrl: './agents-management.component.html',
  styleUrl: './agents-management.component.css'
})
export class AgentsManagementComponent {
  private admin = inject(AdminService);
  private notify = inject(NotificationService);
  router = inject(Router);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly all = signal<AdminAgent[]>([]);
  readonly search = signal('');
  readonly showForm = signal(false);
  newEmail = '';
  newRegion = '';

  readonly agents = computed(() => {
    const term = this.search().toLowerCase().trim();
    return this.all().filter(a => !term || a.fullName.toLowerCase().includes(term) || a.region.toLowerCase().includes(term) || a.agentCode.toLowerCase().includes(term));
  });

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try { this.all.set(await this.admin.agents()); }
    catch (e: any) { this.notify.error(e.message); }
    finally { this.loading.set(false); }
  }

  openAgent(id: string): void { this.router.navigate(['/admin/agents', id]); }

  async addAgent(): Promise<void> {
    if (!this.newEmail.trim()) { this.notify.error('Enter the email the person registered with.'); return; }
    this.saving.set(true);
    try {
      await this.admin.promoteAgent(this.newEmail, this.newRegion);
      this.notify.success('Agent added. They will see the agent portal the next time they sign in.');
      this.newEmail = ''; this.newRegion = ''; this.showForm.set(false);
      this.all.set(await this.admin.agents());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }
}
