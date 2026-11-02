import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, SearchBarComponent, EmptyStateComponent } from '../../../shared/components';

@Component({
  selector: 'app-documents-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, SearchBarComponent, EmptyStateComponent],
  templateUrl: './documents-management.component.html',
  styleUrl: './documents-management.component.css'
})
export class DocumentsManagementComponent {
  private data = inject(MockDataService);

  readonly search = signal('');
  readonly documents = computed(() => {
    const term = this.search().toLowerCase().trim();
    return this.data.documents
      .map(d => ({ ...d, memberName: this.data.getMemberById(d.memberId)?.fullName ?? 'Unknown' }))
      .filter(d => !term || d.name.toLowerCase().includes(term) || d.memberName.toLowerCase().includes(term));
  });
}
