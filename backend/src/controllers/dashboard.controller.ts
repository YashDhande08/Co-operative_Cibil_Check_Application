import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { AuthRequest } from '../middleware/auth.js';

export async function superAdminDashboard(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const [
      totalTenants,
      activeTenants,
      totalBorrowers,
      totalLoans,
      totalNpa,
      totalLegalCases,
      recentTenants,
      loansByStatus,
    ] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      prisma.borrower.count(),
      prisma.loan.count(),
      prisma.npaRecord.count({ where: { status: 'ACTIVE' } }),
      prisma.legalCase.count({ where: { status: { notIn: ['CLOSED', 'DISMISSED'] } } }),
      prisma.tenant.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, type: true, status: true, createdAt: true },
      }),
      prisma.loan.groupBy({
        by: ['status'],
        _count: true,
        _sum: { amount: true },
      }),
    ]);

    const totalLoanAmount = await prisma.loan.aggregate({ _sum: { amount: true } });
    const totalOutstanding = await prisma.loan.aggregate({
      where: { status: { in: ['ACTIVE', 'DISBURSED', 'DEFAULTED'] } },
      _sum: { outstandingAmount: true },
    });

    res.json({
      success: true,
      data: {
        metrics: {
          totalTenants,
          activeTenants,
          totalBorrowers,
          totalLoans,
          totalNpa,
          totalLegalCases,
          totalLoanAmount: Number(totalLoanAmount._sum.amount ?? 0),
          totalOutstanding: Number(totalOutstanding._sum.outstandingAmount ?? 0),
          npaRate:
            totalLoans > 0 ? parseFloat(((totalNpa / totalLoans) * 100).toFixed(2)) : 0,
        },
        recentTenants,
        loansByStatus: loansByStatus.map((s) => ({
          status: s.status,
          count: s._count,
          amount: Number(s._sum.amount ?? 0),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function institutionDashboard(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user!.tenantId;
    if (!tenantId) {
      return res.json({ success: true, data: { message: 'No tenant context' } });
    }

    const [
      activeLoans,
      totalBorrowers,
      activeNpa,
      pendingRecoveries,
      recentLoans,
      riskDistribution,
    ] = await Promise.all([
      prisma.loan.count({ where: { tenantId, status: { in: ['ACTIVE', 'DISBURSED'] } } }),
      prisma.loan.groupBy({ by: ['borrowerId'], where: { tenantId } }).then((g) => g.length),
      prisma.npaRecord.count({ where: { tenantId, status: 'ACTIVE' } }),
      prisma.legalCase.count({
        where: { tenantId, status: { in: ['FILED', 'NOTICE_SENT', 'HEARING', 'EXECUTION'] } },
      }),
      prisma.loan.findMany({
        where: { tenantId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { borrower: { select: { fullName: true } } },
      }),
      prisma.borrower.groupBy({
        by: ['riskCategory'],
        where: { loans: { some: { tenantId } } },
        _count: true,
      }),
    ]);

    const outstanding = await prisma.loan.aggregate({
      where: { tenantId, status: { in: ['ACTIVE', 'DISBURSED', 'DEFAULTED'] } },
      _sum: { outstandingAmount: true },
    });

    const totalLoanCount = await prisma.loan.count({ where: { tenantId } });
    const npaPercentage = totalLoanCount > 0 ? ((activeNpa / totalLoanCount) * 100).toFixed(2) : '0';

    res.json({
      success: true,
      data: {
        metrics: {
          activeLoans,
          totalBorrowers,
          activeNpa,
          pendingRecoveries,
          outstandingAmount: Number(outstanding._sum.outstandingAmount ?? 0),
          npaPercentage: parseFloat(npaPercentage),
        },
        recentLoans,
        riskDistribution: riskDistribution.map((r) => ({
          category: r.riskCategory,
          count: r._count,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}
