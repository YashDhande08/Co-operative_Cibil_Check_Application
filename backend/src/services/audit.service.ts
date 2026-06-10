import { AuditAction, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

interface AuditParams {
  tenantId?: string | null;
  userId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Prisma.InputJsonValue;
}

export async function createAuditLog(params: AuditParams) {
  return prisma.auditLog.create({
    data: {
      tenantId: params.tenantId ?? undefined,
      userId: params.userId ?? undefined,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      description: params.description,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      metadata: params.metadata ?? {},
    },
  });
}
