import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, EmptyStateComponent } from '../../../shared/components';

const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, EmptyStateComponent],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.css'
})
export class DocumentsComponent {
  private data = inject(MockDataService);
  readonly documents = computed(() => this.data.documents.filter(d => d.memberId === CURRENT_MEMBER_ID));
}
