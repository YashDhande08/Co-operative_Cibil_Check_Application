import { Router } from 'express';
import * as loanController from '../controllers/loan.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createLoanSchema, updateLoanSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), loanController.listLoans);
router.get('/:id', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'), loanController.getLoan);
router.post('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER'), validate(createLoanSchema), loanController.createLoan);
router.patch('/:id', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER'), validate(updateLoanSchema), loanController.updateLoan);

export default router;
