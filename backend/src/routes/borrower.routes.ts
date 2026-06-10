import { Router } from 'express';
import * as borrowerController from '../controllers/borrower.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createBorrowerSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), borrowerController.listBorrowers);
router.get('/search', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), borrowerController.searchBorrowers);
router.get('/:id', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), borrowerController.getBorrower);
router.get('/:id/risk', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), borrowerController.getBorrowerRisk);
router.post('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER'), validate(createBorrowerSchema), borrowerController.createBorrower);

export default router;
