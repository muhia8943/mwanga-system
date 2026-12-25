export type PaymentMethod = 'mpesa' | 'bank' | 'cash';

export interface Payment {
  id: string;
  memberId: string;
  memberName: string;
  amount: number;
  method: PaymentMethod;
  mpesaCode?: string;
  date: string;
  status: 'confirmed' | 'pending' | 'failed';
  recordedByAgentId?: string;
  purpose?: 'contribution' | 'registration_fee';
}
