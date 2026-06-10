import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { notFound } from '../utils/errors.js';
import { createAuditLog } from '../services/audit.service.js';
import { AuthRequest } from '../middleware/auth.js';
import { getParam } from '../utils/params.js';

export async function listTenants(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, search, status } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      ...(status ? { status: status as never } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { slug: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { users: true, loans: true } },
          subscriptions: { where: { status: 'ACTIVE' }, take: 1 },
        },
      }),
      prisma.tenant.count({ where }),
    ]);

    res.json({
      success: true,
      data: tenants,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getTenant(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: getParam(req, 'id') },
      include: {
        users: { select: { id: true, email: true, firstName: true, lastName: true, role: true, status: true } },
        subscriptions: true,
        _count: { select: { loans: true, npaRecords: true, legalCases: true } },
      },
    });

    if (!tenant) throw notFound('Tenant not found');
    res.json({ success: true, data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function createTenant(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenant = await prisma.tenant.create({
      data: {
        ...req.body,
        status: 'ACTIVE',
        subscriptions: {
          create: {
            plan: 'STARTER',
            status: 'TRIAL',
            endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            maxUsers: 10,
            maxLoans: 500,
          },
        },
      },
    });

    await createAuditLog({
      userId: req.user!.userId,
      action: 'CREATE',
      entity: 'tenant',
      entityId: tenant.id,
      description: `Created tenant: ${tenant.name}`,
    });

    res.status(201).json({ success: true, data: tenant });
  } catch (err) {
    next(err);
  }
}

export async function updateTenant(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenant = await prisma.tenant.update({
      where: { id: getParam(req, 'id') },
      data: req.body,
    });

    await createAuditLog({
      userId: req.user!.userId,
      action: 'UPDATE',
      entity: 'tenant',
      entityId: tenant.id,
    });

    res.json({ success: true, data: tenant });
  } catch (err) {
    next(err);
  }
}
