import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@prisma/client';
import { verifyAccessToken, TokenPayload } from '../utils/jwt.js';
import { unauthorized, forbidden } from '../utils/errors.js';

export interface AuthRequest extends Request {
  user?: TokenPayload;
}

export function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(unauthorized('Access token required'));
  }

  try {
    const token = header.slice(7);
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(unauthorized('Invalid or expired access token'));
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(forbidden('Insufficient permissions'));
    }
    next();
  };
}

export function tenantGuard(req: AuthRequest, _res: Response, next: NextFunction) {
  if (!req.user) return next(unauthorized());
  if (req.user.role === 'SUPER_ADMIN') return next();

  const tenantId = req.params.tenantId ?? req.body?.tenantId ?? req.query.tenantId;
  if (tenantId && tenantId !== req.user.tenantId) {
    return next(forbidden('Access denied to this tenant'));
  }
  next();
}

export function requireTenant(req: AuthRequest, _res: Response, next: NextFunction) {
  if (!req.user) return next(unauthorized());
  if (req.user.role === 'SUPER_ADMIN') return next();
  if (!req.user.tenantId) return next(forbidden('Tenant context required'));
  next();
}
