export interface Agent {
  id: string;
  agentCode: string;
  fullName: string;
  email: string;
  phone: string;
  region: string;
  isActive: boolean;
  joinedDate: string;
  assignedMemberCount: number;
  totalCollected: number;
  performanceScore: number;
}
