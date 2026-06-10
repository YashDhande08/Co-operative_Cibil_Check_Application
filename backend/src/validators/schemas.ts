import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const createTenantSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
  type: z.enum(['COOPERATIVE_CREDIT_SOCIETY', 'MULTI_STATE_COOPERATIVE', 'CHIT_FUND', 'MONEY_LENDER']),
  registrationNo: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  role: z.enum(['INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER']),
  tenantId: z.string().uuid().optional(),
});

export const createBorrowerSchema = z.object({
  fullName: z.string().min(2),
  aadhaar: z.string().length(12).regex(/^\d+$/).optional(),
  pan: z.string().length(10).regex(/^[A-Z]{5}\d{4}[A-Z]$/).optional(),
  mobile: z.string().min(10).max(15),
  email: z.string().email().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
});

export const createLoanSchema = z.object({
  borrowerId: z.string().uuid(),
  loanType: z.enum(['PERSONAL', 'BUSINESS', 'GOLD', 'VEHICLE', 'HOME', 'EDUCATION', 'CHIT', 'MICROFINANCE', 'OTHER']),
  amount: z.number().positive(),
  interestRate: z.number().min(0).max(100),
  tenureMonths: z.number().int().positive(),
  purpose: z.string().optional(),
  collateral: z.string().optional(),
  disbursementDate: z.string().datetime().optional(),
});

export const updateLoanSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'DISBURSED', 'ACTIVE', 'CLOSED', 'DEFAULTED', 'WRITTEN_OFF']).optional(),
  outstandingAmount: z.number().min(0).optional(),
  purpose: z.string().optional(),
});

export const createLegalCaseSchema = z.object({
  borrowerId: z.string().uuid(),
  loanId: z.string().uuid().optional(),
  caseType: z.enum(['MCS_ACT_101', 'MCS_ACT_91', 'NI_ACT_138', 'ARBITRATION', 'SUMMARY_SUIT', 'OTHER_COURT']),
  courtName: z.string().optional(),
  filingDate: z.string().datetime(),
  claimAmount: z.number().positive(),
  description: z.string().optional(),
  nextHearingDate: z.string().datetime().optional(),
});

export const legalCaseUpdateSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  hearingDate: z.string().datetime().optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
