import { Injectable, inject } from '@angular/core';
import { MemberDocument } from '../models';
import { toDocument } from '../models/mappers';
import { AuthService } from './auth.service';
import { MemberService } from './member.service';
import { SupabaseService } from './supabase.service';
import { unwrap } from './db-utils';

const BUCKET = 'member-documents';
const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export type DocumentRow = MemberDocument & { filePath: string };

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private sb = inject(SupabaseService).client;
  private members = inject(MemberService);
  private auth = inject(AuthService);

  async list(): Promise<DocumentRow[]> {
    const memberId = await this.members.requireId();
    const res = await this.sb.from('documents').select('*').eq('member_id', memberId).order('uploaded_at', { ascending: false });
    return (unwrap(res) ?? []).map(toDocument);
  }

  /** Uploads to the private bucket under <member_id>/..., then records it in the documents table. */
  async upload(file: File, type: MemberDocument['type'], claimId?: string): Promise<void> {
    if (!ALLOWED.includes(file.type)) throw new Error('Please upload a PDF, JPG, PNG or WebP file.');
    if (file.size > MAX_BYTES) throw new Error('That file is larger than 10 MB.');

    const memberId = await this.members.requireId();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${memberId}/${crypto.randomUUID()}-${safeName}`;

    const up = await this.sb.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (up.error) throw new Error(up.error.message);

    const res = await this.sb.from('documents').insert({
      member_id: memberId, claim_id: claimId ?? null, name: file.name, type, file_path: path,
      uploaded_by: this.auth.currentUser()!.id,
    });
    if (res.error) {
      await this.sb.storage.from(BUCKET).remove([path]); // don't leave an orphaned file
      throw new Error(res.error.message);
    }
  }

  /** The bucket is private, so files are opened through short-lived signed links. */
  async signedUrl(filePath: string): Promise<string> {
    const { data, error } = await this.sb.storage.from(BUCKET).createSignedUrl(filePath, 60);
    if (error || !data) throw new Error('Could not open that document.');
    return data.signedUrl;
  }
}
