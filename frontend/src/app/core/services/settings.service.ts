import { Injectable, inject } from '@angular/core';
import { SystemSettings } from '../models';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

const DEFAULTS: SystemSettings = {
  organization_name: 'Mwanga Comforts', support_email: '', support_phone: '',
  registration_fee: 200, payment_reminder_days: 5, auto_suspend_overdue_days: 60, maintenance_mode: false,
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private sb = inject(SupabaseService).client;
  private checkedAt = 0;
  private maintenance = false;

  async load(): Promise<SystemSettings> {
    const rows = unwrap(await this.sb.from('app_settings').select('key, value')) ?? [];
    const out: any = { ...DEFAULTS };
    for (const r of rows) out[r.key] = r.value;
    return out as SystemSettings;
  }

  /** Writes only the settings that changed (admin only; the database validates every value). */
  async save(next: SystemSettings, previous: SystemSettings): Promise<void> {
    for (const key of Object.keys(next) as (keyof SystemSettings)[]) {
      if (next[key] === previous[key]) continue;
      unwrap(await this.sb.from('app_settings').upsert({ key, value: next[key] }));
    }
    this.checkedAt = 0;
  }

  /** True while maintenance mode is on. Cached for 30 seconds so route changes stay fast. */
  async isMaintenance(): Promise<boolean> {
    if (Date.now() - this.checkedAt < 30_000) return this.maintenance;
    try {
      const res = await this.sb.from('app_settings').select('value').eq('key', 'maintenance_mode').maybeSingle();
      this.maintenance = res.data?.value === true;
      this.checkedAt = Date.now();
    } catch { /* if the check fails, do not lock people out */ }
    return this.maintenance;
  }
}
