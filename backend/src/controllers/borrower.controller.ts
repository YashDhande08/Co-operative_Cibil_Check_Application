import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { encrypt } from '../utils/encryption.js';
import { notFound, conflict } from '../utils/errors.js';
import { createAuditLog } from '../services/audit.service.js';
import { updateBorrowerRisk } from '../services/risk.service.js';
import { AuthRequest } from '../middleware/auth.js';
import { getParam } from '../utils/params.js';

export async function listBorrowers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, search, riskCategory } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      ...(riskCategory ? { riskCategory: riskCategory as never } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { mobile: { contains: search } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [borrowers, total] = await Promise.all([
      prisma.borrower.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          mobile: true,
          email: true,
          city: true,
          state: true,
          riskScore: true,
          riskCategory: true,
          isBlacklisted: true,
          createdAt: true,
          _count: { select: { loans: true } },
        },
      }),
      prisma.borrower.count({ where }),
    ]);

    res.json({
      success: true,
      data: borrowers,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function searchBorrowers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { q, aadhaar, pan, mobile } = req.query as Record<string, string>;

    const conditions = [];

    if (q) {
      conditions.push(
        { fullName: { contains: q, mode: 'insensitive' as const } },
        { mobile: { contains: q } }
      );
    }
    if (mobile) conditions.push({ mobile });
    if (aadhaar) conditions.push({ aadhaarEncrypted: encrypt(aadhaar) });
    if (pan) conditions.push({ panEncrypted: encrypt(pan.toUpperCase()) });

    const borrowers = await prisma.borrower.findMany({
      where: conditions.length ? { OR: conditions } : {},
      take: 20,
      include: {
        loans: {
          select: {
            id: true,
            loanNumber: true,
            amount: true,
            status: true,
            tenant: { select: { name: true } },
          },
        },
        _count: { select: { npaRecords: true, legalCases: true } },
      },
    });

    res.json({ success: true, data: borrowers });
  } catch (err) {
    next(err);
  }
}

export async function getBorrower(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const borrower = await prisma.borrower.findUnique({
      where: { id: getParam(req, 'id') },
      include: {
        documents: true,
        loans: {
          include: {
            tenant: { select: { id: true, name: true } },
            installments: { where: { status: 'OVERDUE' }, take: 5 },
          },
          orderBy: { createdAt: 'desc' },
        },
        npaRecords: { where: { status: 'ACTIVE' } },
        legalCases: { where: { status: { notIn: ['CLOSED', 'DISMISSED'] } } },
      },
    });

    if (!borrower) throw notFound('Borrower not found');

    const { aadhaarEncrypted, panEncrypted, ...safeBorrower } = borrower;
    res.json({
      success: true,
      data: {
        ...safeBorrower,
        hasAadhaar: !!aadhaarEncrypted,
        hasPan: !!panEncrypted,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createBorrower(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { aadhaar, pan, dateOfBirth, ...data } = req.body;

    if (aadhaar) {
      const existing = await prisma.borrower.findUnique({
        where: { aadhaarEncrypted: encrypt(aadhaar) },
      });
      if (existing) throw conflict('Borrower with this Aadhaar already exists');
    }

    if (pan) {
      const existing = await prisma.borrower.findUnique({
        where: { panEncrypted: encrypt(pan.toUpperCase()) },
      });
      if (existing) throw conflict('Borrower with this PAN already exists');
    }

    const duplicate = await prisma.borrower.findFirst({
      where: { mobile: data.mobile },
    });

    const borrower = await prisma.borrower.create({
      data: {
        ...data,
        aadhaarEncrypted: aadhaar ? encrypt(aadhaar) : undefined,
        panEncrypted: pan ? encrypt(pan.toUpperCase()) : undefined,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      },
    });

    await updateBorrowerRisk(borrower.id);

    await createAuditLog({
      tenantId: req.user?.tenantId,
      userId: req.user!.userId,
      action: 'CREATE',
      entity: 'borrower',
      entityId: borrower.id,
      description: duplicate ? 'Potential duplicate borrower detected' : undefined,
      metadata: duplicate ? { duplicateId: duplicate.id } : {},
    });

    res.status(201).json({
      success: true,
      data: borrower,
      duplicateWarning: duplicate
        ? { id: duplicate.id, fullName: duplicate.fullName, mobile: duplicate.mobile }
        : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function getBorrowerRisk(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const borrower = await updateBorrowerRisk(getParam(req, 'id'));
    if (!borrower) throw notFound('Borrower not found');

    const [loans, npaCount, legalCount] = await Promise.all([
      prisma.loan.groupBy({
        by: ['tenantId'],
        where: { borrowerId: getParam(req, 'id'), status: { in: ['ACTIVE', 'DISBURSED', 'DEFAULTED'] } },
        _count: true,
        _sum: { outstandingAmount: true },
      }),
      prisma.npaRecord.count({ where: { borrowerId: getParam(req, 'id'), status: 'ACTIVE' } }),
      prisma.legalCase.count({
        where: { borrowerId: getParam(req, 'id'), status: { notIn: ['CLOSED', 'DISMISSED', 'SETTLED'] } },
      }),
    ]);

    res.json({
      success: true,
      data: {
        riskScore: borrower.riskScore,
        riskCategory: borrower.riskCategory,
        factors: {
          institutions: loans.length,
          totalOutstanding: loans.reduce((s, l) => s + Number(l._sum?.outstandingAmount ?? 0), 0),
          activeNpaRecords: npaCount,
          activeLegalCases: legalCount,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
