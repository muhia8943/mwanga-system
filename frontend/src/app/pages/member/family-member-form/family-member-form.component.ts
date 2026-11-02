import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';
import { Relationship } from '../../../core/models';

@Component({
  selector: 'app-family-member-form',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './family-member-form.component.html',
  styleUrl: './family-member-form.component.css'
})
export class FamilyMemberFormComponent {
  private notify = inject(NotificationService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly isEditMode = signal(this.route.snapshot.paramMap.get('id') !== 'new' && !!this.route.snapshot.paramMap.get('id'));

  fullName = '';
  relationship: Relationship = 'child';
  dateOfBirth = '';
  idNumber = '';
  mobileNumber = '';

  save(): void {
    this.notify.success(this.isEditMode() ? 'Family member updated.' : 'Family member added.');
    this.router.navigate(['/member/family']);
  }

  cancel(): void {
    this.router.navigate(['/member/family']);
  }
}
