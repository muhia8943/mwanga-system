import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserNotificationService } from '../../../core/services/user-notification.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, EmptyStateComponent, LoadingSpinnerComponent } from '../../../shared/components';
import { AppNotification } from '../../../core/models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent, EmptyStateComponent, LoadingSpinnerComponent],
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css'
})
export class NotificationsComponent {
  private svc = inject(UserNotificationService);
  private toast = inject(NotificationService);

  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(true);

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.notifications.set(await this.svc.list());
    } catch (e: any) {
      this.toast.error(e.message);
    } finally {
      this.loading.set(false);
    }
  }

  async markAllRead(): Promise<void> {
    const before = this.notifications();
    this.notifications.set(before.map(n => ({ ...n, isRead: true })));
    try {
      await this.svc.markAllRead();
    } catch (e: any) {
      this.notifications.set(before); // roll back
      this.toast.error(e.message);
    }
  }

  async markRead(n: AppNotification): Promise<void> {
    if (n.isRead) return;
    const before = this.notifications();
    this.notifications.set(before.map(x => x.id === n.id ? { ...x, isRead: true } : x));
    try {
      await this.svc.markRead(n.id);
    } catch (e: any) {
      this.notifications.set(before);
      this.toast.error(e.message);
    }
  }
}
