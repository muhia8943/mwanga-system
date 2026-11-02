import { Injectable } from '@angular/core';
import {
  Plan, Member, Agent, Contribution, Payment, Claim,
  MemberDocument, AppNotification, AuditLogEntry, User
} from '../models';

@Injectable({ providedIn: 'root' })
export class MockDataService {

  readonly plans: Plan[] = [
    {
      id: 'p1', name: 'Mwanga Afya Cover', type: 'afya',
      description: 'Health & maternity support — inpatient and maternal care costs.',
      maxCompensation: 200000, isActive: true,
      gradeRates: [
        { grade: 'G1', label: 'Grade 1 — Singles', monthlyAmount: 200 },
        { grade: 'G2', label: 'Grade 2 — Couples', monthlyAmount: 300 },
        { grade: 'G3', label: 'Grade 3 — Nuclear Family', monthlyAmount: 400 },
        { grade: 'G4', label: 'Grade 4 — Nuclear + Parents (Principal)', monthlyAmount: 600 },
        { grade: 'G5', label: 'Grade 5 — Nuclear + Both Spouse Parents', monthlyAmount: 800 },
      ]
    },
    {
      id: 'p2', name: 'Mwanga Farewell Cover', type: 'farewell',
      description: 'Bereavement support — funeral & burial expenses.',
      maxCompensation: 112000, isActive: true,
      gradeRates: [
        { grade: 'G1', label: 'Grade 1 — Singles', monthlyAmount: 200 },
        { grade: 'G2', label: 'Grade 2 — Couples', monthlyAmount: 250 },
        { grade: 'G3', label: 'Grade 3 — Nuclear Family', monthlyAmount: 300 },
      ]
    },
    {
      id: 'p3', name: 'Mwanga Hybrid Cover', type: 'hybrid',
      description: 'Combined Afya + Farewell protection in one membership.',
      maxCompensation: 200000, isActive: true,
      gradeRates: [
        { grade: 'G1', label: 'Grade 1 — Singles', monthlyAmount: 400 },
        { grade: 'G2', label: 'Grade 2 — Couples', monthlyAmount: 550 },
      ]
    },
    {
      id: 'p4', name: 'Masomo Cover', type: 'masomo',
      description: 'Education support for school-related costs.',
      maxCompensation: 50000, isActive: true,
      gradeRates: [
        { grade: 'G1', label: 'Per Child', monthlyAmount: 150 },
      ]
    },
  ];

  readonly members: Member[] = [
    {
      id: 'm1', memberNumber: 'MC-00124', fullName: 'Jane Wanjiru', email: 'jane.w@example.com',
      phone: '0712345678', idNumber: '23456781', dateOfBirth: '1988-04-12', gender: 'Female',
      maritalStatus: 'Married', villageOrTown: 'Kakamega', planId: 'p1', planName: 'Mwanga Afya Cover',
      grade: 'G3', status: 'active', registeredByAgentId: 'a1', joinedDate: '2025-02-10',
      balance: 2400, familyMembers: [
        { id: 'f1', memberId: 'm1', fullName: 'Peter Wanjiru', relationship: 'spouse', dateOfBirth: '1985-01-05' },
        { id: 'f2', memberId: 'm1', fullName: 'Grace Wanjiru', relationship: 'child', dateOfBirth: '2012-06-20' },
      ]
    },
    {
      id: 'm2', memberNumber: 'MC-00125', fullName: 'Samuel Otieno', email: 'sam.o@example.com',
      phone: '0722334455', idNumber: '28871122', dateOfBirth: '1979-11-02', gender: 'Male',
      maritalStatus: 'Married', villageOrTown: 'Eldoret', planId: 'p3', planName: 'Mwanga Hybrid Cover',
      grade: 'G2', status: 'active', registeredByAgentId: 'a2', joinedDate: '2024-11-03',
      balance: 0, familyMembers: []
    },
    {
      id: 'm3', memberNumber: 'MC-00126', fullName: 'Mercy Achieng', email: 'mercy.a@example.com',
      phone: '0733112233', idNumber: '30011224', dateOfBirth: '1995-07-19', gender: 'Female',
      maritalStatus: 'Single', villageOrTown: 'Bungoma', planId: 'p2', planName: 'Mwanga Farewell Cover',
      grade: 'G1', status: 'pending', registeredByAgentId: 'a1', joinedDate: '2026-08-01',
      balance: 200, familyMembers: []
    },
    {
      id: 'm4', memberNumber: 'MC-00098', fullName: 'Onesmas Omuti', email: 'onesmas.o@example.com',
      phone: '0711002233', idNumber: '19885544', dateOfBirth: '1972-03-30', gender: 'Male',
      maritalStatus: 'Married', villageOrTown: 'Vihiga', planId: 'p1', planName: 'Mwanga Afya Cover',
      grade: 'G4', status: 'suspended', registeredByAgentId: 'a3', joinedDate: '2024-01-15',
      balance: 6000, familyMembers: []
    },
  ];

  readonly agents: Agent[] = [
    { id: 'a1', agentCode: 'AG-01', fullName: 'Leah Mulongo Imbiakha', email: 'leah@mwangacomforts.co.ke', phone: '0700111222', region: 'Kakamega', isActive: true, joinedDate: '2023-05-01', assignedMemberCount: 48, totalCollected: 312000, performanceScore: 92 },
    { id: 'a2', agentCode: 'AG-02', fullName: 'Ruth Nashimiyu', email: 'ruth@mwangacomforts.co.ke', phone: '0700333444', region: 'Trans Nzoia', isActive: true, joinedDate: '2023-08-12', assignedMemberCount: 36, totalCollected: 198000, performanceScore: 81 },
    { id: 'a3', agentCode: 'AG-03', fullName: 'Timothy Cherewa', email: 'timothy@mwangacomforts.co.ke', phone: '0700555666', region: 'Bungoma', isActive: true, joinedDate: '2024-02-20', assignedMemberCount: 29, totalCollected: 145000, performanceScore: 76 },
  ];

  readonly contributions: Contribution[] = [
    { id: 'c1', memberId: 'm1', amount: 400, period: 'Sep 2026', dueDate: '2026-09-05', paidDate: '2026-09-03', status: 'paid' },
    { id: 'c2', memberId: 'm1', amount: 400, period: 'Oct 2026', dueDate: '2026-10-05', status: 'due' },
    { id: 'c3', memberId: 'm1', amount: 400, period: 'Aug 2026', dueDate: '2026-08-05', paidDate: '2026-08-04', status: 'paid' },
    { id: 'c4', memberId: 'm4', amount: 600, period: 'Jul 2026', dueDate: '2026-07-05', status: 'overdue' },
  ];

  readonly payments: Payment[] = [
    { id: 'pay1', memberId: 'm1', memberName: 'Jane Wanjiru', amount: 400, method: 'mpesa', mpesaCode: 'QU1AJS34HS', date: '2026-09-03', status: 'confirmed', recordedByAgentId: 'a1' },
    { id: 'pay2', memberId: 'm2', memberName: 'Samuel Otieno', amount: 550, method: 'mpesa', mpesaCode: 'RT8KSL02MN', date: '2026-09-28', status: 'confirmed', recordedByAgentId: 'a2' },
    { id: 'pay3', memberId: 'm3', memberName: 'Mercy Achieng', amount: 200, method: 'cash', date: '2026-08-01', status: 'confirmed', recordedByAgentId: 'a1' },
    { id: 'pay4', memberId: 'm4', memberName: 'Onesmas Omuti', amount: 600, method: 'mpesa', mpesaCode: 'PL9QWE11XZ', date: '2026-10-01', status: 'pending', recordedByAgentId: 'a3' },
  ];

  readonly claims: Claim[] = [
    { id: 'cl1', claimNumber: 'CLM-2026-014', memberId: 'm1', memberName: 'Jane Wanjiru', type: 'afya', description: 'Hospitalization at Kakamega County Hospital', amountRequested: 18000, status: 'under_review', submittedDate: '2026-09-20', submittedByAgentId: 'a1', documents: ['discharge_summary.pdf'] },
    { id: 'cl2', claimNumber: 'CLM-2026-009', memberId: 'm4', memberName: 'Onesmas Omuti', type: 'farewell', description: 'Funeral claim for next of kin', amountRequested: 112000, amountApproved: 112000, status: 'approved', submittedDate: '2026-07-10', reviewedDate: '2026-07-14', submittedByAgentId: 'a3', documents: ['death_cert.pdf', 'burial_permit.pdf'] },
    { id: 'cl3', claimNumber: 'CLM-2026-021', memberId: 'm2', memberName: 'Samuel Otieno', type: 'afya', description: 'Maternity delivery support', amountRequested: 9000, status: 'paid', amountApproved: 9000, submittedDate: '2026-06-02', reviewedDate: '2026-06-05', submittedByAgentId: 'a2', documents: ['maternity_bill.pdf'] },
  ];

  readonly documents: MemberDocument[] = [
    { id: 'd1', memberId: 'm1', name: 'National ID Copy', type: 'id_copy', uploadedDate: '2025-02-10', fileUrl: '#' },
    { id: 'd2', memberId: 'm1', name: 'Registration Form', type: 'registration_form', uploadedDate: '2025-02-10', fileUrl: '#' },
  ];

  readonly notifications: AppNotification[] = [
    { id: 'n1', title: 'Payment Received', message: 'Your September contribution of Ksh 400 was confirmed.', type: 'payment', isRead: false, createdAt: '2026-09-03T10:00:00Z' },
    { id: 'n2', title: 'Claim Update', message: 'Your claim CLM-2026-014 is now under review.', type: 'claim', isRead: false, createdAt: '2026-09-21T08:30:00Z' },
    { id: 'n3', title: 'Payment Reminder', message: 'Your October contribution of Ksh 400 is due on 05 Oct 2026.', type: 'reminder', isRead: true, createdAt: '2026-09-28T09:00:00Z' },
  ];

  readonly auditLog: AuditLogEntry[] = [
    { id: 'al1', actor: 'Leah Mulongo Imbiakha', actorRole: 'agent', action: 'Registered new member', target: 'Mercy Achieng (MC-00126)', timestamp: '2026-08-01T11:20:00Z' },
    { id: 'al2', actor: 'Dr Geoffrey Siganga', actorRole: 'admin', action: 'Approved claim', target: 'CLM-2026-009', timestamp: '2026-07-14T14:05:00Z' },
    { id: 'al3', actor: 'Jane Wanjiru', actorRole: 'member', action: 'Updated profile details', target: 'Self', timestamp: '2026-09-15T09:40:00Z' },
  ];

  readonly demoUsers: (User & { password: string })[] = [
    { id: 'u1', fullName: 'Jane Wanjiru', email: 'member@mwanga.test', password: 'password', phone: '0712345678', role: 'member', isActive: true, createdAt: '2025-02-10' },
    { id: 'u2', fullName: 'Leah Mulongo Imbiakha', email: 'agent@mwanga.test', password: 'password', phone: '0700111222', role: 'agent', isActive: true, createdAt: '2023-05-01' },
    { id: 'u3', fullName: 'Dr Geoffrey Siganga', email: 'admin@mwanga.test', password: 'password', phone: '0750858282', role: 'admin', isActive: true, createdAt: '2023-01-01' },
  ];

  getMemberById(id: string): Member | undefined {
    return this.members.find(m => m.id === id);
  }
  getAgentById(id: string): Agent | undefined {
    return this.agents.find(a => a.id === id);
  }
  getClaimById(id: string): Claim | undefined {
    return this.claims.find(c => c.id === id);
  }
  getPlanById(id: string): Plan | undefined {
    return this.plans.find(p => p.id === id);
  }
  contributionsForMember(memberId: string): Contribution[] {
    return this.contributions.filter(c => c.memberId === memberId);
  }
  claimsForMember(memberId: string): Claim[] {
    return this.claims.filter(c => c.memberId === memberId);
  }
  membersForAgent(agentId: string): Member[] {
    return this.members.filter(m => m.registeredByAgentId === agentId);
  }
}
