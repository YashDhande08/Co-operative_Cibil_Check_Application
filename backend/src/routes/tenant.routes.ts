import { Router } from 'express';
import * as tenantController from '../controllers/tenant.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTenantSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('SUPER_ADMIN'), tenantController.listTenants);
router.get('/:id', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN'), tenantController.getTenant);
router.post('/', authorize('SUPER_ADMIN'), validate(createTenantSchema), tenantController.createTenant);
router.patch('/:id', authorize('SUPER_ADMIN'), tenantController.updateTenant);

export default router;
