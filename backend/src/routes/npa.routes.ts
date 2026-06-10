import { Router } from 'express';
import * as npaController from '../controllers/npa.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), npaController.listNpaRecords);
router.get('/dashboard', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), npaController.npaDashboard);
router.post('/detect', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN'), npaController.runNpaDetection);

export default router;
