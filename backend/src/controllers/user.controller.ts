import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { forbidden, badRequest } from '../utils/errors.js';
import { createAuditLog } from '../services/audit.service.js';
import { AuthRequest } from '../middleware/auth.js';

export async function listUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenantId =
      req.user!.role === 'SUPER_ADMIN'
        ? (req.query.tenantId as string | undefined)
        : req.user!.tenantId;

    const where = tenantId ? { tenantId } : {};

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        tenant: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tenantId =
      req.user!.role === 'SUPER_ADMIN' ? req.body.tenantId : req.user!.tenantId;

    if (!tenantId) throw badRequest('Tenant ID is required');

    if (req.user!.role === 'INSTITUTION_ADMIN' && req.body.role === 'SUPER_ADMIN') {
      throw forbidden('Cannot create super admin users');
    }

    const passwordHash = await bcrypt.hash(req.body.password, 12);

    const user = await prisma.user.create({
      data: {
        email: req.body.email,
        passwordHash,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        phone: req.body.phone,
        role: req.body.role,
        tenantId,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        status: true,
      },
    });

    await createAuditLog({
      tenantId,
      userId: req.user!.userId,
      action: 'CREATE',
      entity: 'user',
      entityId: user.id,
    });

    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}
