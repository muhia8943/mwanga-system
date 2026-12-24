import { Injectable, inject } from '@angular/core';
import { AppNotification } from '../models';
import { toNotification } from '../models/mappers';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

/** In-app notifications stored in the database (not to be confused with NotificationService, the toast bus). */
@Injectable({ providedIn: 'root' })
export class UserNotificationService {
  private sb = inject(SupabaseService).client;
  private auth = inject(AuthService);

  async list(): Promise<AppNotification[]> {
    await this.auth.ready;
    const userId = this.auth.currentUser()?.id;
    if (!userId) return [];
    const res = await this.sb.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100);
    return (unwrap(res) ?? []).map(toNotification);
  }

  async markRead(id: string): Promise<void> {
    unwrap(await this.sb.from('notifications').update({ is_read: true }).eq('id', id));
  }

  async markAllRead(): Promise<void> {
    const userId = this.auth.currentUser()?.id;
    if (!userId) return;
    unwrap(await this.sb.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false));
  }
}
