import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { SettingsService } from '../../../core/services/settings.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PageHeaderComponent, LoadingSpinnerComponent, ConfirmDialogComponent } from '../../../shared/components';
import { BillingTask, SystemSettings } from '../../../core/models';

@Component({
  selector: 'app-system-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, PageHeaderComponent, LoadingSpinnerComponent, ConfirmDialogComponent],
  templateUrl: './system-settings.component.html',
  styleUrl: './system-settings.component.css'
})
export class SystemSettingsComponent {
  private settingsSvc = inject(SettingsService);
  private admin = inject(AdminService);
  private notify = inject(NotificationService);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly running = signal<BillingTask | null>(null);
  readonly activeTab = signal<'general' | 'notifications' | 'financial' | 'security'>('general');
  readonly confirmTask = signal<BillingTask | null>(null);

  form!: SystemSettings;
  private saved!: SystemSettings;

  readonly taskInfo: Record<BillingTask, { label: string; help: string }> = {
    contributions: { label: 'Create this month\'s contributions', help: 'Adds this month\'s contribution for every active member. Safe to run twice: nobody is billed twice.' },
    overdue: { label: 'Mark overdue contributions', help: 'Flags unpaid contributions past their due date as overdue.' },
    reminders: { label: 'Send payment reminders', help: 'Sends an in-app reminder to members whose contribution falls due within the reminder window. Nobody gets the same reminder twice.' },
    suspend: { label: 'Suspend long-overdue members', help: 'Suspends active members who have a contribution overdue for longer than the auto-suspend limit.' },
  };

  readonly tasks: BillingTask[] = ['contributions', 'overdue', 'reminders', 'suspend'];

  constructor() { this.load(); }

  private async load(): Promise<void> {
    try {
      this.saved = await this.settingsSvc.load();
      this.form = { ...this.saved };
    } catch (e: any) {
      this.notify.error(e.message);
      this.saved = this.form = { organization_name: '', support_email: '', support_phone: '', registration_fee: 200, payment_reminder_days: 5, auto_suspend_overdue_days: 60, maintenance_mode: false };
    } finally {
      this.loading.set(false);
    }
  }

  async save(): Promise<void> {
    this.saving.set(true);
    try {
      const next: SystemSettings = {
        ...this.form,
        registration_fee: Number(this.form.registration_fee),
        payment_reminder_days: Number(this.form.payment_reminder_days),
        auto_suspend_overdue_days: Number(this.form.auto_suspend_overdue_days),
      };
      await this.settingsSvc.save(next, this.saved);
      this.saved = { ...next }; this.form = { ...next };
      this.notify.success('Settings saved.');
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.saving.set(false);
    }
  }

  async runTask(): Promise<void> {
    const task = this.confirmTask();
    this.confirmTask.set(null);
    if (!task) return;
    this.running.set(task);
    try {
      const n = await this.admin.runBilling(task);
      this.notify.success(`${this.taskInfo[task].label}: ${n} ${n === 1 ? 'record' : 'records'} affected.`);
    } catch (e: any) {
      this.notify.error(e.message);
    } finally {
      this.running.set(null);
    }
  }
}
