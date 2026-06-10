import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { notFound, forbidden } from '../utils/errors.js';
import { createAuditLog } from '../services/audit.service.js';
import { updateBorrowerRisk } from '../services/risk.service.js';
import { AuthRequest } from '../middleware/auth.js';
import { getParam } from '../utils/params.js';

function generateCaseNumber(): string {
  return `LC${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 5).toUpperCase()}`;
}

export async function listLegalCases(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, status, caseType } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      ...(req.user!.role !== 'SUPER_ADMIN' ? { tenantId: req.user!.tenantId! } : {}),
      ...(status ? { status: status as never } : {}),
      ...(caseType ? { caseType: caseType as never } : {}),
    };

    const [cases, total] = await Promise.all([
      prisma.legalCase.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          borrower: { select: { id: true, fullName: true, mobile: true } },
          loan: { select: { loanNumber: true } },
          _count: { select: { updates: true } },
        },
      }),
      prisma.legalCase.count({ where }),
    ]);

    res.json({
      success: true,
      data: cases,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getLegalCase(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const legalCase = await prisma.legalCase.findUnique({
      where: { id: getParam(req, 'id') },
      include: {
        borrower: true,
        loan: true,
        updates: { orderBy: { createdAt: 'desc' } },
        createdBy: { select: { firstName: true, lastName: true } },
      },
    });

    if (!legalCase) throw notFound('Legal case not found');
    if (req.user!.role !== 'SUPER_ADMIN' && legalCase.tenantId !== req.user!.tenantId) {
      throw forbidden();
    }

    res.json({ success: true, data: legalCase });
  } catch (err) {
    next(err);
  }
}

export async function createLegalCase(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenantId = req.user!.tenantId;
    if (!tenantId) throw forbidden('Tenant context required');

    const { filingDate, nextHearingDate, ...rest } = req.body;

    const legalCase = await prisma.legalCase.create({
      data: {
        ...rest,
        tenantId,
        createdById: req.user!.userId,
        caseNumber: generateCaseNumber(),
        filingDate: new Date(filingDate),
        nextHearingDate: nextHearingDate ? new Date(nextHearingDate) : undefined,
      },
      include: { borrower: { select: { fullName: true } } },
    });

    await updateBorrowerRisk(rest.borrowerId);

    await createAuditLog({
      tenantId,
      userId: req.user!.userId,
      action: 'LEGAL_ACTION',
      entity: 'legal_case',
      entityId: legalCase.id,
      description: `Filed ${legalCase.caseType} case for ${legalCase.borrower.fullName}`,
    });

    res.status(201).json({ success: true, data: legalCase });
  } catch (err) {
    next(err);
  }
}

export async function addCaseUpdate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const existing = await prisma.legalCase.findUnique({ where: { id: getParam(req, 'id') } });
    if (!existing) throw notFound('Legal case not found');
    if (req.user!.role !== 'SUPER_ADMIN' && existing.tenantId !== req.user!.tenantId) {
      throw forbidden();
    }

    const { hearingDate, ...rest } = req.body;

    const update = await prisma.legalCaseUpdate.create({
      data: {
        caseId: getParam(req, 'id'),
        ...rest,
        hearingDate: hearingDate ? new Date(hearingDate) : undefined,
      },
    });

    if (hearingDate) {
      await prisma.legalCase.update({
        where: { id: getParam(req, 'id') },
        data: { nextHearingDate: new Date(hearingDate) },
      });
    }

    await createAuditLog({
      tenantId: existing.tenantId,
      userId: req.user!.userId,
      action: 'UPDATE',
      entity: 'legal_case_update',
      entityId: update.id,
    });

    res.status(201).json({ success: true, data: update });
  } catch (err) {
    next(err);
  }
}
