import { Router } from 'express';
import * as legalController from '../controllers/legal.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createLegalCaseSchema, legalCaseUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'RECOVERY_OFFICER'), legalController.listLegalCases);
router.get('/:id', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'RECOVERY_OFFICER'), legalController.getLegalCase);
router.post('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'RECOVERY_OFFICER'), validate(createLegalCaseSchema), legalController.createLegalCase);
router.post('/:id/updates', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN', 'RECOVERY_OFFICER'), validate(legalCaseUpdateSchema), legalController.addCaseUpdate);

export default router;
