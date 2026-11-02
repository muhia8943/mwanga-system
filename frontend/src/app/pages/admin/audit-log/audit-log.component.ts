import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, SearchBarComponent, EmptyStateComponent } from '../../../shared/components';
import { UserRole } from '../../../core/models';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, SearchBarComponent, EmptyStateComponent],
  templateUrl: './audit-log.component.html',
  styleUrl: './audit-log.component.css'
})
export class AuditLogComponent {
  private data = inject(MockDataService);

  readonly search = signal('');
  readonly roleFilter = signal<UserRole | 'all'>('all');

  readonly entries = computed(() => {
    const term = this.search().toLowerCase().trim();
    const role = this.roleFilter();
    return [...this.data.auditLog]
      .filter(e => (role === 'all' || e.actorRole === role) && (!term || e.actor.toLowerCase().includes(term) || e.action.toLowerCase().includes(term) || e.target.toLowerCase().includes(term)))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  });
}
