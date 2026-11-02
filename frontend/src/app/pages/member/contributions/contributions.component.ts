import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent } from '../../../shared/components';

const CURRENT_MEMBER_ID = 'm1';

@Component({
  selector: 'app-contributions',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './contributions.component.html',
  styleUrl: './contributions.component.css'
})
export class ContributionsComponent {
  private data = inject(MockDataService);
  readonly contributions = computed(() => this.data.contributionsForMember(CURRENT_MEMBER_ID));
}
