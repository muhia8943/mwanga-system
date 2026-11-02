export interface MemberDocument {
  id: string;
  memberId: string;
  name: string;
  type: 'id_copy' | 'registration_form' | 'claim_document' | 'other';
  uploadedDate: string;
  fileUrl: string;
}
