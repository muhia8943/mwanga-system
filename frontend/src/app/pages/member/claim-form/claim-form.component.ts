import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';
import { ClaimType } from '../../../core/models';

@Component({
  selector: 'app-claim-form',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './claim-form.component.html',
  styleUrl: './claim-form.component.css'
})
export class ClaimFormComponent {
  private notify = inject(NotificationService);
  router = inject(Router);

  type: ClaimType = 'afya';
  description = '';
  amountRequested = 0;
  fileName = signal('');
  submitting = signal(false);

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.fileName.set(input.files?.length ? input.files[0].name : '');
  }

  submit(): void {
    this.submitting.set(true);
    setTimeout(() => {
      this.submitting.set(false);
      this.notify.success('Claim submitted. Our team will review it shortly.');
      this.router.navigate(['/member/claims']);
    }, 700);
  }
}
