import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MockDataService } from '../../../core/services/mock-data.service';
import { PageHeaderComponent, StatusBadgeComponent } from '../../../shared/components';

@Component({
  selector: 'app-plans-management',
  standalone: true,
  imports: [CommonModule, RouterModule, PageHeaderComponent, StatusBadgeComponent],
  templateUrl: './plans-management.component.html',
  styleUrl: './plans-management.component.css'
})
export class PlansManagementComponent {
  data = inject(MockDataService);
}
