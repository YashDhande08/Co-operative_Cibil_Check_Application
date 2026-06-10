import { Router } from 'express';
import * as auditController from '../controllers/audit.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN'), auditController.listAuditLogs);

export default router;
