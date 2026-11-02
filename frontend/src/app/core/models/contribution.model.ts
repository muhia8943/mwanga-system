export interface Contribution {
  id: string;
  memberId: string;
  amount: number;
  period: string;
  dueDate: string;
  paidDate?: string;
  status: 'paid' | 'due' | 'overdue';
}
