import { Injectable, effect, inject, signal } from '@angular/core';
import { Member } from '../models';
import { toMember } from '../models/mappers';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

const MEMBER_SELECT = '*, plans(name), family_members(*)';

/** The signed-in member's own record (cached in a signal). */
@Injectable({ providedIn: 'root' })
export class MemberService {
  private sb = inject(SupabaseService).client;
  private auth = inject(AuthService);

  readonly member = signal<Member | null>(null);
  private inflight: Promise<Member | null> | null = null;

  constructor() {
    // Drop the cached record on logout so the next user never sees it.
    effect(() => { if (!this.auth.currentUser()) this.member.set(null); }, { allowSignalWrites: true });
  }

  /** Loads (once) and returns the signed-in member's record. Pass force=true to refetch. */
  async load(force = false): Promise<Member | null> {
    if (!force && this.member()) return this.member();
    if (this.inflight) return this.inflight;

    this.inflight = (async () => {
      await this.auth.ready;
      const userId = this.auth.currentUser()?.id;
      if (!userId) return null;
      const res = await this.sb.from('members').select(MEMBER_SELECT).eq('user_id', userId).maybeSingle();
      const row = unwrap(res);
      const m = row ? toMember(row) : null;
      this.member.set(m);
      return m;
    })().finally(() => { this.inflight = null; });

    return this.inflight;
  }

  /** Members may only edit these four fields (enforced again in the database). */
  async updateProfile(patch: { fullName: string; phone: string; maritalStatus: string; villageOrTown: string }): Promise<Member> {
    const current = await this.load();
    if (!current) throw new Error('No member record found for your account.');
    const res = await this.sb.from('members')
      .update({
        full_name: patch.fullName.trim(), phone: patch.phone.trim(),
        marital_status: patch.maritalStatus, village_or_town: patch.villageOrTown.trim(),
      })
      .eq('id', current.id)
      .select(MEMBER_SELECT)
      .single();
    const m = toMember(unwrap(res));
    this.member.set(m);
    return m;
  }

  /** Throws if the signed-in user has no member row (should not happen — created at sign-up). */
  async requireId(): Promise<string> {
    const m = await this.load();
    if (!m) throw new Error('No member record found for your account.');
    return m.id;
  }
}
