import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent } from '../../../shared/components';
import { MemberStatus } from '../../../core/models';

@Component({
  selector: 'app-members-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, SearchBarComponent, EmptyStateComponent],
  templateUrl: './members-management.component.html',
  styleUrl: './members-management.component.css'
})
export class MembersManagementComponent {
  private data = inject(MockDataService);
  router = inject(Router);

  readonly search = signal('');
  readonly statusFilter = signal<MemberStatus | 'all'>('all');

  readonly members = computed(() => {
    const term = this.search().toLowerCase().trim();
    const status = this.statusFilter();
    return this.data.members.filter(m =>
      (status === 'all' || m.status === status) &&
      (!term || m.fullName.toLowerCase().includes(term) || m.memberNumber.toLowerCase().includes(term))
    );
  });

  openMember(id: string): void {
    this.router.navigate(['/admin/members', id]);
  }
}
