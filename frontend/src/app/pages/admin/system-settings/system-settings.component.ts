import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent } from '../../../shared/components';

@Component({
  selector: 'app-system-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent],
  templateUrl: './system-settings.component.html',
  styleUrl: './system-settings.component.css'
})
export class SystemSettingsComponent {
  private notify = inject(NotificationService);

  organizationName = 'Mwanga Comforts';
  supportEmail = 'info@mwangacomforts.co.ke';
  supportPhone = '0750 858282';
  registrationFee = 200;
  paymentReminderDays = 5;
  autoSuspendOverdueDays = 60;
  smsNotifications = true;
  emailNotifications = true;
  maintenanceMode = false;

  readonly activeTab = signal<'general' | 'notifications' | 'financial' | 'security'>('general');

  save(): void {
    this.notify.success('Settings saved.');
  }
}
