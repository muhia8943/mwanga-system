import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, SearchBarComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../shared/components';

@Component({
  selector: 'app-agents-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, SearchBarComponent, EmptyStateComponent, StatusBadgeComponent],
  templateUrl: './agents-management.component.html',
  styleUrl: './agents-management.component.css'
})
export class AgentsManagementComponent {
  private data = inject(MockDataService);
  router = inject(Router);

  readonly search = signal('');
  readonly agents = computed(() => {
    const term = this.search().toLowerCase().trim();
    return this.data.agents.filter(a => !term || a.fullName.toLowerCase().includes(term) || a.region.toLowerCase().includes(term));
  });

  openAgent(id: string): void {
    this.router.navigate(['/admin/agents', id]);
  }
}
