import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, SearchBarComponent } from '../../../shared/components';

const CURRENT_AGENT_ID = 'a1';

@Component({
  selector: 'app-assigned-members',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent, SearchBarComponent],
  templateUrl: './assigned-members.component.html',
  styleUrl: './assigned-members.component.css'
})
export class AssignedMembersComponent {
  private data = inject(MockDataService);
  private router = inject(Router);

  readonly search = signal('');
  readonly allMembers = computed(() => this.data.membersForAgent(CURRENT_AGENT_ID));

  readonly members = computed(() => {
    const term = this.search().toLowerCase().trim();
    if (!term) return this.allMembers();
    return this.allMembers().filter(m =>
      m.fullName.toLowerCase().includes(term) || m.memberNumber.toLowerCase().includes(term)
    );
  });

  openMember(id: string): void {
    this.router.navigate(['/agent/assigned-members', id]);
  }
}
