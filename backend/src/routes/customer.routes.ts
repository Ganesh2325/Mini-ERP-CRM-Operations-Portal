import { Router } from 'express';
import * as customerController from '../controllers/customer.controller';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/errorHandler';
import { createCustomerSchema, updateCustomerSchema, createFollowUpSchema } from '../validators/schemas';

const router = Router();

router.use(authenticate);

router.get('/follow-ups/all', requirePermission('followup:read'), customerController.listAllFollowUps);

router.get('/', requirePermission('customer:read'), customerController.listCustomers);
router.get('/:id', requirePermission('customer:read'), customerController.getCustomer);
router.post(
  '/',
  requirePermission('customer:create'),
  validateBody(createCustomerSchema),
  customerController.createCustomer
);
router.put(
  '/:id',
  requirePermission('customer:update'),
  validateBody(updateCustomerSchema),
  customerController.updateCustomer
);

router.get(
  '/:customerId/follow-ups',
  requirePermission('followup:read'),
  customerController.listFollowUps
);
router.post(
  '/:customerId/follow-ups',
  requirePermission('followup:create'),
  validateBody(createFollowUpSchema),
  customerController.createFollowUp
);

export default router;
