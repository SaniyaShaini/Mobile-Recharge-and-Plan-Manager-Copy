export type UserRole = 'SUBSCRIBER' | 'ADMIN';

export type SubscriberStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export type PlanCategory =
  | 'Popular Plans'
  | 'Unlimited Plans'
  | 'Data Plans'
  | 'Long Validity Plans';

export interface Subscriber {
  subscriberId: number;
  fullName: string;
  email: string;
  mobileNumber: string;
  registrationDate: string;
  status: SubscriberStatus;
}

export interface Plan {
  planId: number;
  planName: string;
  price: number;
  validityDays: number;
  dataLimit: string;
  callingBenefits: string;
  smsBenefits: string;
  category: PlanCategory | string;
  description: string;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface Recharge {
  rechargeId: number;
  subscriberId: number;
  planId: number;
  mobileNumber: string;
  rechargeAmount: number;
  rechargeDate: string;
  expiryDate: string;
  paymentMethod: string;
  paymentStatus: string;
  rechargeStatus: string;
  planName?: string;
  subscriberName?: string;
}

export interface CategoryBreakdown {
  category: string;
  count: number;
  revenue: number;
}

export interface DashboardStats {
  totalSubscribers: number;
  activeSubscribers?: number;
  totalPlans: number;
  activePlans?: number;
  totalRecharges: number;
  activeRecharges?: number;
  totalRechargeAmount: number;
  categoryBreakdown?: CategoryBreakdown[];
}

export interface HealthStatus {
  ok: boolean;
  latencyMs: number;
  database: string;
  version: string;
}

export interface AuthResponse {
  message?: string;
  token: string;
  role: UserRole;
  subscriber?: Subscriber;
  email?: string;
}
