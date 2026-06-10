import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { notFound, forbidden } from '../utils/errors.js';
import { createAuditLog } from '../services/audit.service.js';
import { updateBorrowerRisk } from '../services/risk.service.js';
import { AuthRequest } from '../middleware/auth.js';
import { getParam } from '../utils/params.js';

function generateLoanNumber(): string {
  const prefix = 'LN';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}${timestamp}${random}`;
}

function calculateEmi(principal: number, annualRate: number, tenureMonths: number): number {
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return principal / tenureMonths;
  return (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
    (Math.pow(1 + monthlyRate, tenureMonths) - 1);
}

async function generateInstallments(
  loanId: string,
  principal: number,
  annualRate: number,
  tenureMonths: number,
  emiAmount: number,
  startDate: Date
) {
  const monthlyRate = annualRate / 12 / 100;
  let balance = principal;
  const installments = [];

  for (let i = 1; i <= tenureMonths; i++) {
    const interest = balance * monthlyRate;
    const principalPart = emiAmount - interest;
    balance -= principalPart;

    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i);

    installments.push({
      loanId,
      installmentNo: i,
      dueDate,
      amount: Math.round(emiAmount * 100) / 100,
      principal: Math.round(principalPart * 100) / 100,
      interest: Math.round(interest * 100) / 100,
    });
  }

  await prisma.loanInstallment.createMany({ data: installments });
}

export async function listLoans(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, search, status, borrowerId } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      ...(req.user!.role !== 'SUPER_ADMIN' ? { tenantId: req.user!.tenantId! } : {}),
      ...(status ? { status: status as never } : {}),
      ...(borrowerId ? { borrowerId } : {}),
      ...(search
        ? {
            OR: [
              { loanNumber: { contains: search, mode: 'insensitive' as const } },
              { borrower: { fullName: { contains: search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };

    const [loans, total] = await Promise.all([
      prisma.loan.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          borrower: { select: { id: true, fullName: true, mobile: true, riskCategory: true } },
          tenant: { select: { id: true, name: true } },
        },
      }),
      prisma.loan.count({ where }),
    ]);

    res.json({
      success: true,
      data: loans,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const loan = await prisma.loan.findUnique({
      where: { id: getParam(req, 'id') },
      include: {
        borrower: true,
        tenant: { select: { id: true, name: true } },
        installments: { orderBy: { installmentNo: 'asc' } },
        npaRecords: true,
        legalCases: true,
      },
    });

    if (!loan) throw notFound('Loan not found');
    if (req.user!.role !== 'SUPER_ADMIN' && loan.tenantId !== req.user!.tenantId) {
      throw forbidden();
    }

    res.json({ success: true, data: loan });
  } catch (err) {
    next(err);
  }
}

export async function createLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user!.tenantId;
    if (!tenantId) throw forbidden('Tenant context required');

    const { borrowerId, amount, interestRate, tenureMonths, disbursementDate, ...rest } = req.body;
    const emiAmount = calculateEmi(amount, interestRate, tenureMonths);
    const disbDate = disbursementDate ? new Date(disbursementDate) : new Date();
    const maturityDate = new Date(disbDate);
    maturityDate.setMonth(maturityDate.getMonth() + tenureMonths);

    const loan = await prisma.loan.create({
      data: {
        ...rest,
        tenantId,
        borrowerId,
        createdById: req.user!.userId,
        loanNumber: generateLoanNumber(),
        amount,
        interestRate,
        tenureMonths,
        emiAmount,
        outstandingAmount: amount,
        disbursementDate: disbDate,
        maturityDate,
        status: 'DISBURSED',
      },
      include: { borrower: { select: { fullName: true } } },
    });

    await generateInstallments(loan.id, amount, interestRate, tenureMonths, emiAmount, disbDate);
    await updateBorrowerRisk(borrowerId);

    await createAuditLog({
      tenantId,
      userId: req.user!.userId,
      action: 'CREATE',
      entity: 'loan',
      entityId: loan.id,
      description: `Created loan ${loan.loanNumber} for ${loan.borrower.fullName}`,
    });

    res.status(201).json({ success: true, data: loan });
  } catch (err) {
    next(err);
  }
}

export async function updateLoan(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const existing = await prisma.loan.findUnique({ where: { id: getParam(req, 'id') } });
    if (!existing) throw notFound('Loan not found');
    if (req.user!.role !== 'SUPER_ADMIN' && existing.tenantId !== req.user!.tenantId) {
      throw forbidden();
    }

    const loan = await prisma.loan.update({
      where: { id: getParam(req, 'id') },
      data: req.body,
    });

    await updateBorrowerRisk(existing.borrowerId);

    await createAuditLog({
      tenantId: existing.tenantId,
      userId: req.user!.userId,
      action: 'UPDATE',
      entity: 'loan',
      entityId: loan.id,
    });

    res.json({ success: true, data: loan });
  } catch (err) {
    next(err);
  }
}
