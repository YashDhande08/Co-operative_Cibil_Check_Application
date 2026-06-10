export type UserRole = 'SUPER_ADMIN' | 'INSTITUTION_ADMIN' | 'LOAN_OFFICER' | 'RECOVERY_OFFICER';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone?: string;
  tenant?: {
    id: string;
    name: string;
    slug: string;
    type: string;
  };
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  pagination?: Pagination;
}

export interface Borrower {
  id: string;
  fullName: string;
  mobile: string;
  email?: string;
  city?: string;
  state?: string;
  riskScore: number;
  riskCategory: string;
  isBlacklisted: boolean;
  createdAt: string;
  _count?: { loans: number };
}

export interface Loan {
  id: string;
  loanNumber: string;
  loanType: string;
  amount: string;
  interestRate: string;
  tenureMonths: number;
  emiAmount: string;
  status: string;
  outstandingAmount: string;
  disbursementDate?: string;
  maturityDate?: string;
  borrower?: { id: string; fullName: string; mobile: string; riskCategory: string };
  tenant?: { id: string; name: string };
}

export interface NpaRecord {
  id: string;
  status: string;
  overdueAmount: string;
  overdueDays: number;
  classifiedAt: string;
  borrower: { id: string; fullName: string; mobile: string; riskCategory: string };
  loan: { id: string; loanNumber: string; amount: string; outstandingAmount: string };
}

export interface LegalCase {
  id: string;
  caseNumber: string;
  caseType: string;
  status: string;
  courtName?: string;
  filingDate: string;
  claimAmount: string;
  nextHearingDate?: string;
  borrower: { id: string; fullName: string; mobile: string };
  loan?: { loanNumber: string };
  _count?: { updates: number };
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  type: string;
  status: string;
  city?: string;
  state?: string;
  createdAt: string;
  _count?: { users: number; loans: number };
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  description?: string;
  createdAt: string;
  user?: { email: string; firstName: string; lastName: string };
  tenant?: { name: string };
}
