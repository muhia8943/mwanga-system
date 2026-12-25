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

/** Live performance figures for one agent (from the agent_stats database view). */
export interface AgentStats {
  agentId: string;
  agentCode: string;
  region: string;
  membersTotal: number;
  membersActive: number;
  totalCollected: number;
  claimsFiled: number;
  claimsResolved: number;
  collectionRate: number;
  retentionRate: number;
  performanceScore: number;
}
