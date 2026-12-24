import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ClaimService } from '../../../core/services/claim.service';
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
  private claims = inject(ClaimService);
  private notify = inject(NotificationService);
  router = inject(Router);

  type: ClaimType = 'afya';
  description = '';
  amountRequested: number | null = null;
  private file: File | null = null;
  fileName = signal('');
  submitting = signal(false);

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.file = input.files?.length ? input.files[0] : null;
    this.fileName.set(this.file?.name ?? '');
  }

  async submit(): Promise<void> {
    if (!this.amountRequested || this.amountRequested <= 0) return;
    this.submitting.set(true);
    try {
      const result = await this.claims.submit({
        type: this.type, description: this.description, amountRequested: this.amountRequested, file: this.file,
      });
      if (result.documentFailed) {
        this.notify.info(`Claim ${result.claimNumber} submitted, but the document could not be uploaded. You can add it from the Documents page.`);
      } else {
        this.notify.success(`Claim ${result.claimNumber} submitted. Our team will review it shortly.`);
      }
      this.router.navigate(['/member/claims']);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.submitting.set(false);
    }
  }
}
