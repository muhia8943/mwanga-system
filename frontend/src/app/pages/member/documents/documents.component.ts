import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentService, DocumentRow } from '../../../core/services/document.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { MemberDocument } from '../../../core/models';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.css'
})
export class DocumentsComponent {
  private svc = inject(DocumentService);
  private notify = inject(NotificationService);

  readonly documents = signal<DocumentRow[]>([]);
  readonly loading = signal(true);
  readonly uploading = signal(false);

  uploadType: MemberDocument['type'] = 'id_copy';

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.documents.set(await this.svc.list());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    try {
      await this.svc.upload(file, this.uploadType);
      this.notify.success('Document uploaded.');
      this.documents.set(await this.svc.list());
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.uploading.set(false);
      input.value = ''; // allow re-selecting the same file
    }
  }

  async view(doc: DocumentRow): Promise<void> {
    try {
      const url = await this.svc.signedUrl(doc.filePath);
      window.open(url, '_blank', 'noopener');
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
