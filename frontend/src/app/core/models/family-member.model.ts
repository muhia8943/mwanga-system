export type Relationship = 'spouse' | 'child' | 'parent' | 'sibling' | 'other';

export interface FamilyMember {
  id: string;
  memberId: string;
  fullName: string;
  relationship: Relationship;
  dateOfBirth: string;
  idNumber?: string;
  mobileNumber?: string;
}
