import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/super-admin', authorize('SUPER_ADMIN'), dashboardController.superAdminDashboard);
router.get('/institution', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), dashboardController.institutionDashboard);

export default router;
