export type ClaimType = 'afya' | 'farewell';
export type ClaimStatus = 'submitted' | 'under_review' | 'approved' | 'rejected' | 'paid';

export interface Claim {
  id: string;
  claimNumber: string;
  memberId: string;
  memberName: string;
  type: ClaimType;
  description: string;
  amountRequested: number;
  amountApproved?: number;
  status: ClaimStatus;
  submittedDate: string;
  reviewedDate?: string;
  submittedByAgentId?: string;
  documents: string[];
  notes?: string;
}
