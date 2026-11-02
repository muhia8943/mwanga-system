import { FamilyMember } from './family-member.model';

export type MemberStatus = 'active' | 'pending' | 'suspended' | 'lapsed';

export interface Member {
  id: string;
  memberNumber: string;
  fullName: string;
  email: string;
  phone: string;
  idNumber: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female';
  maritalStatus: string;
  villageOrTown: string;
  planId: string;
  planName: string;
  grade: string;
  status: MemberStatus;
  registeredByAgentId?: string;
  joinedDate: string;
  balance: number;
  familyMembers: FamilyMember[];
}
