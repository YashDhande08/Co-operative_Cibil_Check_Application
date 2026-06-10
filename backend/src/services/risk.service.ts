import { RiskCategory } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

interface RiskFactors {
  activeLoans: number;
  totalOutstanding: number;
  npaCount: number;
  legalCaseCount: number;
  crossInstitutionLoans: number;
  overdueInstallments: number;
}

export function calculateRiskScore(factors: RiskFactors): { score: number; category: RiskCategory } {
  let score = 0;

  score += Math.min(factors.activeLoans * 5, 20);
  score += Math.min(Math.floor(factors.totalOutstanding / 100000) * 3, 25);
  score += factors.npaCount * 15;
  score += factors.legalCaseCount * 20;
  score += Math.min(factors.crossInstitutionLoans * 8, 24);
  score += Math.min(factors.overdueInstallments * 3, 15);

  score = Math.min(score, 100);

  let category: RiskCategory;
  if (score >= 75) category = RiskCategory.CRITICAL;
  else if (score >= 50) category = RiskCategory.HIGH;
  else if (score >= 25) category = RiskCategory.MEDIUM;
  else category = RiskCategory.LOW;

  return { score, category };
}

export async function updateBorrowerRisk(borrowerId: string) {
  const [loans, npaRecords, legalCases, overdueInstallments] = await Promise.all([
    prisma.loan.findMany({
      where: { borrowerId, status: { in: ['ACTIVE', 'DISBURSED', 'DEFAULTED'] } },
      select: { outstandingAmount: true, tenantId: true },
    }),
    prisma.npaRecord.count({ where: { borrowerId, status: 'ACTIVE' } }),
    prisma.legalCase.count({
      where: { borrowerId, status: { notIn: ['CLOSED', 'DISMISSED', 'SETTLED'] } },
    }),
    prisma.loanInstallment.count({
      where: {
        status: 'OVERDUE',
        loan: { borrowerId },
      },
    }),
  ]);

  const tenantIds = new Set(loans.map((l) => l.tenantId));
  const totalOutstanding = loans.reduce((sum, l) => sum + Number(l.outstandingAmount), 0);

  const { score, category } = calculateRiskScore({
    activeLoans: loans.length,
    totalOutstanding,
    npaCount: npaRecords,
    legalCaseCount: legalCases,
    crossInstitutionLoans: tenantIds.size,
    overdueInstallments,
  });

  return prisma.borrower.update({
    where: { id: borrowerId },
    data: { riskScore: score, riskCategory: category },
  });
}
