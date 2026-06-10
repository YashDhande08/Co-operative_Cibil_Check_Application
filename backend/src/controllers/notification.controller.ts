import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';
import { notFound } from '../utils/errors.js';
import { AuthRequest } from '../middleware/auth.js';
import { getParam } from '../utils/params.js';

export async function listNotifications(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query as Record<string, string>;
    const skip = (Number(page) - 1) * Number(limit);

    const where = {
      userId: req.user!.userId,
      ...(unreadOnly === 'true' ? { isRead: false } : {}),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId: req.user!.userId, isRead: false } }),
    ]);

    res.json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
    });
  } catch (err) {
    next(err);
  }
}

export async function markAsRead(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const notification = await prisma.notification.findFirst({
      where: { id: getParam(req, 'id'), userId: req.user!.userId },
    });

    if (!notification) throw notFound('Notification not found');

    const updated = await prisma.notification.update({
      where: { id: getParam(req, 'id') },
      data: { isRead: true },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.userId, isRead: false },
      data: { isRead: true },
    });

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}
