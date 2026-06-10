import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { detectAndCreateNpaRecords, markOverdueInstallments } from '../services/npa.service.js';
import { AuthRequest } from '../middleware/auth.js';

export async function listNpaRecords(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, status } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      ...(req.user!.role !== 'SUPER_ADMIN' ? { tenantId: req.user!.tenantId! } : {}),
      ...(status ? { status: status as never } : {}),
    };

    const [records, total] = await Promise.all([
      prisma.npaRecord.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { classifiedAt: 'desc' },
        include: {
          borrower: { select: { id: true, fullName: true, mobile: true, riskCategory: true } },
          loan: { select: { id: true, loanNumber: true, amount: true, outstandingAmount: true } },
        },
      }),
      prisma.npaRecord.count({ where }),
    ]);

    res.json({
      success: true,
      data: records,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function npaDashboard(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenantFilter =
      req.user!.role !== 'SUPER_ADMIN' ? { tenantId: req.user!.tenantId! } : {};

    const [activeNpa, totalLoans, overdueInstallments, recoveredThisMonth] = await Promise.all([
      prisma.npaRecord.count({ where: { ...tenantFilter, status: 'ACTIVE' } }),
      prisma.loan.count({ where: { ...tenantFilter, status: { in: ['ACTIVE', 'DISBURSED'] } } }),
      prisma.loanInstallment.count({
        where: { status: 'OVERDUE', loan: tenantFilter },
      }),
      prisma.npaRecord.count({
        where: {
          ...tenantFilter,
          status: 'RECOVERED',
          recoveredAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
        },
      }),
    ]);

    const npaPercentage = totalLoans > 0 ? ((activeNpa / totalLoans) * 100).toFixed(2) : '0';

    const recentNpa = await prisma.npaRecord.findMany({
      where: { ...tenantFilter, status: 'ACTIVE' },
      take: 10,
      orderBy: { classifiedAt: 'desc' },
      include: {
        borrower: { select: { fullName: true, riskCategory: true } },
        loan: { select: { loanNumber: true, outstandingAmount: true } },
      },
    });

    res.json({
      success: true,
      data: {
        activeNpa,
        totalLoans,
        overdueInstallments,
        recoveredThisMonth,
        npaPercentage: parseFloat(npaPercentage),
        recentNpa,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function runNpaDetection(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const overdueCount = await markOverdueInstallments();
    const tenantId = req.user!.role !== 'SUPER_ADMIN' ? req.user!.tenantId! : undefined;
    const created = await detectAndCreateNpaRecords(tenantId);

    res.json({
      success: true,
      data: { overdueMarked: overdueCount, npaCreated: created.length, records: created },
    });
  } catch (err) {
    next(err);
  }
}
