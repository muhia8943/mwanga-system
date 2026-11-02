export type PlanType = 'afya' | 'farewell' | 'hybrid' | 'masomo';

export interface Plan {
  id: string;
  name: string;
  type: PlanType;
  description: string;
  gradeRates: GradeRate[];
  maxCompensation: number;
  isActive: boolean;
}

export interface GradeRate {
  grade: string;
  label: string;
  monthlyAmount: number;
}
