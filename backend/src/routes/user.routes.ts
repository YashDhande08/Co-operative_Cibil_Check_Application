import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN'), userController.listUsers);
router.post('/', authorize('SUPER_ADMIN', 'INSTITUTION_ADMIN'), validate(createUserSchema), userController.createUser);

export default router;
