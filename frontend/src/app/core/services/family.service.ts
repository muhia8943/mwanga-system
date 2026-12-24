import { Injectable, inject } from '@angular/core';
import { FamilyMember, Relationship } from '../models';
import { toFamilyMember } from '../models/mappers';
import { MemberService } from './member.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

export interface FamilyMemberInput {
  fullName: string; relationship: Relationship; dateOfBirth: string; idNumber?: string; mobileNumber?: string;
}

const toRow = (i: FamilyMemberInput) => ({
  full_name: i.fullName.trim(), relationship: i.relationship, date_of_birth: i.dateOfBirth,
  id_number: i.idNumber?.trim() || null, mobile_number: i.mobileNumber?.trim() || null,
});

@Injectable({ providedIn: 'root' })
export class FamilyService {
  private sb = inject(SupabaseService).client;
  private members = inject(MemberService);

  async list(): Promise<FamilyMember[]> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('family_members').select('*').eq('member_id', memberId).order('created_at');
    return (unwrap(res) ?? []).map(toFamilyMember);
  }

  async get(id: string): Promise<FamilyMember | null> {
    const res = await this.sb.from('family_members').select('*').eq('id', id).maybeSingle();
    const row = unwrap(res);
    return row ? toFamilyMember(row) : null;
  }

  async add(input: FamilyMemberInput): Promise<void> {
    const memberId = await this.members.requireId();
    unwrap(await this.sb.from('family_members').insert({ ...toRow(input), member_id: memberId }));
  }

  async update(id: string, input: FamilyMemberInput): Promise<void> {
    unwrap(await this.sb.from('family_members').update(toRow(input)).eq('id', id));
  }

  async remove(id: string): Promise<void> {
    unwrap(await this.sb.from('family_members').delete().eq('id', id));
  }
}
