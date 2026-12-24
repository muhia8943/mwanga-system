import { Injectable, inject } from '@angular/core';
import { Claim, ClaimType } from '../models';
import { toClaim } from '../models/mappers';
import { AuthService } from './auth.service';
import { DocumentService } from './document.service';
import { MemberService } from './member.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

const CLAIM_SELECT = '*, documents(name)';

@Injectable({ providedIn: 'root' })
export class ClaimService {
  private sb = inject(SupabaseService).client;
  private members = inject(MemberService);
  private docs = inject(DocumentService);
  private auth = inject(AuthService);

  async list(): Promise<Claim[]> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('claims').select(CLAIM_SELECT).eq('member_id', memberId).order('created_at', { ascending: false });
    return (unwrap(res) ?? []).map(toClaim);
  }

  async get(id: string): Promise<Claim | null> {
    const res = await this.sb.from('claims').select(CLAIM_SELECT).eq('id', id).maybeSingle();
    const row = unwrap(res);
    return row ? toClaim(row) : null;
  }

  /**
   * Submits a claim, then uploads the optional supporting document.
   * Returns { documentFailed: true } if the claim saved but the file upload did not.
   */
  async submit(input: { type: ClaimType; description: string; amountRequested: number; file?: File | null }): Promise<{ claimNumber: string; documentFailed: boolean }> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('claims').insert({
      member_id: memberId,
      type: input.type,
      description: input.description.trim(),
      amount_requested: input.amountRequested,
      submitted_by: this.auth.currentUser()!.id,
    }).select('id, claim_number').single();
    const claim = unwrap(res);

    let documentFailed = false;
    if (input.file) {
      try {
        await this.docs.upload(input.file, 'claim_document', claim.id);
      } catch {
        documentFailed = true;
      }
    }
    return { claimNumber: claim.claim_number, documentFailed };
  }
}
