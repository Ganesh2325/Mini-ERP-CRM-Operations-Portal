import { Router } from 'express';
import { z } from 'zod';
import * as authController from '../controllers/auth.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']),
});

const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']).optional(),
  isActive: z.boolean().optional(),
});

const router = Router();

router.get('/roles', authenticate, requirePermission('roles:read'), authController.getRolesMatrix);

router.get('/', authenticate, requirePermission('user:read'), authController.listUsers);
router.get('/:id', authenticate, requirePermission('user:read'), authController.getUser);
router.post(
  '/',
  authenticate,
  requirePermission('user:create'),
  validateBody(createUserSchema),
  authController.createUser
);
router.put(
  '/:id',
  authenticate,
  requirePermission('user:update'),
  validateBody(updateUserSchema),
  authController.updateUser
);

export default router;
